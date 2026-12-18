using Core.Dtos;
using Core.Entities;
using Core.Interfaces;
using Core.Specifications;
using SharedKernel.Interfaces;

namespace Core.Services;

/// <summary>
/// Orchestre les retours des partenaires externes (entrepôt, entreprise de livraison, service de paiement)
/// ainsi que le délai d'attente de 24 h (TP1, section 4.2).
/// </summary>
public class ProcessusPartenaireService
{
    private readonly IAsyncRepository<Commande> _commandes;
    private readonly IPaymentService _paiement;
    private readonly IEmailService _courriel;
    private readonly JournalPartenaires _journal;
    private readonly ParametresTraitement _params;
    private readonly TimeProvider _horloge;

    public ProcessusPartenaireService(
        IAsyncRepository<Commande> commandes,
        IPaymentService paiement,
        IEmailService courriel,
        JournalPartenaires journal,
        ParametresTraitement parametres,
        TimeProvider horloge)
    {
        _commandes = commandes;
        _paiement = paiement;
        _courriel = courriel;
        _journal = journal;
        _params = parametres;
        _horloge = horloge;
    }

    private Task<Commande?> ChargerAsync(string numero, CancellationToken ct) =>
        _commandes.FirstOrDefaultAsync(new CommandeParNumeroSpec(numero), ct);

    public async Task<IReadOnlyList<CommandeSimulateurDto>> ListerCommandesAsync(CancellationToken ct = default)
    {
        var list = await _commandes.ListAsync(new ToutesLesCommandesSpec(), ct);
        return list.Select(c => new CommandeSimulateurDto(
            c.Numero,
            c.Statut.ToString(),
            c.NomClient,
            c.Total,
            c.NumeroSuivi,
            c.ActionRequise,
            c.PretePourExpedition,
            c.TentativesLivraison,
            c.Remboursement is null ? null : $"{c.Remboursement.Montant:0.00} $ ({c.Remboursement.Statut})"
        )).ToList();
    }

    public Task<IReadOnlyList<MessagePartenaireDto>> ListerMessagesAsync(string? numero, CancellationToken ct = default) =>
        _journal.ListerAsync(numero, ct);

    public Task<IReadOnlyList<CourrielSimule>> ListerCourrielsAsync(CancellationToken ct = default) =>
        _courriel.ListerAsync(ct);

    // ==================== ENTREPÔT ====================

    public async Task<Resultat<CommandeDto>> DemarrerPreparationAsync(string numero, CancellationToken ct = default)
    {
        var c = await ChargerAsync(numero, ct);
        if (c is null) return Resultat<CommandeDto>.Echec(TypeErreur.NonTrouve, "Commande introuvable.");
        try { c.DemarrerPreparation(); }
        catch (DomainException e) { return Resultat<CommandeDto>.Echec(TypeErreur.Conflit, e.Message); }

        await _commandes.UpdateAsync(c, ct);
        await _journal.EnregistrerAsync(c.Numero, Partenaire.Entrepot, DirectionMessage.Entrant, "preparation-demarree", null, ct);
        return Resultat.Ok(c.ToDto());
    }

    public async Task<Resultat<CommandeDto>> TerminerPreparationAsync(string numero, CancellationToken ct = default)
    {
        var c = await ChargerAsync(numero, ct);
        if (c is null) return Resultat<CommandeDto>.Echec(TypeErreur.NonTrouve, "Commande introuvable.");
        try { c.TerminerPreparation(); }
        catch (DomainException e) { return Resultat<CommandeDto>.Echec(TypeErreur.Conflit, e.Message); }

        await _commandes.UpdateAsync(c, ct);
        await _journal.EnregistrerAsync(c.Numero, Partenaire.Entrepot, DirectionMessage.Entrant, "preparation-terminee", null, ct);

        var transporteur = _params.Transporteurs.Length > 0 ? _params.Transporteurs[0] : "Purolator";
        await _journal.EnregistrerAsync(c.Numero, Partenaire.Transporteur, DirectionMessage.Sortant, "demande-prise-en-charge",
            new { transporteur, modeLivraison = c.ModeLivraison.ToString(), nbColis = 1, ville = c.Adresse.Ville }, ct);
        return Resultat.Ok(c.ToDto());
    }

    public async Task<Resultat<CommandeDto>> SignalerProduitsIndisponiblesAsync(string numero, IReadOnlyCollection<int> produitIds, CancellationToken ct = default)
    {
        var c = await ChargerAsync(numero, ct);
        if (c is null) return Resultat<CommandeDto>.Echec(TypeErreur.NonTrouve, "Commande introuvable.");
        var maintenant = _horloge.GetUtcNow().UtcDateTime;
        try { c.SignalerProduitsIndisponibles(produitIds, maintenant, _params.DelaiReponseHeures); }
        catch (DomainException e) { return Resultat<CommandeDto>.Echec(TypeErreur.Conflit, e.Message); }

        await _commandes.UpdateAsync(c, ct);
        var noms = c.Lignes.Where(l => l.Indisponible).Select(l => l.Nom).ToList();
        await _journal.EnregistrerAsync(c.Numero, Partenaire.Entrepot, DirectionMessage.Entrant, "produits-indisponibles",
            new { produitIds, produits = noms }, ct);

        var corps = $"Bonjour {c.NomClient},\n\n" +
                    $"Un ou plusieurs produits de votre commande {c.Numero} ne peuvent malheureusement plus être fournis :\n" +
                    string.Join("\n", noms.Select(n => $" - {n}")) + "\n\n" +
                    $"Veuillez vous connecter à l'application Web Kipepeo dans un délai de {_params.DelaiReponseHeures} heures afin d'accepter " +
                    $"l'expédition partielle (avec remboursement des articles manquants) ou demander l'annulation complète.\n" +
                    $"Sans réponse de votre part dans ce délai, la commande sera automatiquement annulée et remboursée.\n\nL'équipe Kipepeo";
        await _courriel.EnvoyerAsync(new CourrielMessage(c.CourrielClient, $"Kipepeo – Action requise pour votre commande {c.Numero}", corps), ct);

        return Resultat.Ok(c.ToDto());
    }

    public async Task<Resultat<CommandeDto>> EnregistrerColisRetourneAsync(string numero, CancellationToken ct = default)
    {
        var c = await ChargerAsync(numero, ct);
        if (c is null) return Resultat<CommandeDto>.Echec(TypeErreur.NonTrouve, "Commande introuvable.");
        try { c.RetournerColisALEntrepot(); }
        catch (DomainException e) { return Resultat<CommandeDto>.Echec(TypeErreur.Conflit, e.Message); }

        await _commandes.UpdateAsync(c, ct);
        await _journal.EnregistrerAsync(c.Numero, Partenaire.Entrepot, DirectionMessage.Entrant, "colis-retourne", null, ct);

        var r = await _paiement.DemanderRemboursementAsync(c.ReferencePaiement, c.Remboursement!.Montant, c.Numero, ct);
        await _journal.EnregistrerAsync(c.Numero, Partenaire.ServicePaiement, DirectionMessage.Sortant, "demande-remboursement",
            new { montant = c.Remboursement.Montant, motif = c.Remboursement.Motif, reference = r.Reference }, ct);
        return Resultat.Ok(c.ToDto());
    }

    // ==================== TRANSPORTEUR ====================

    public async Task<Resultat<CommandeDto>> TraiterPriseEnChargeAsync(string numero, PriseEnChargeDto dto, CancellationToken ct = default)
    {
        var c = await ChargerAsync(numero, ct);
        if (c is null) return Resultat<CommandeDto>.Echec(TypeErreur.NonTrouve, "Commande introuvable.");
        if (!c.PretePourExpedition)
            return Resultat<CommandeDto>.Echec(TypeErreur.Conflit, "La commande n'est pas encore prête à être expédiée.");

        var transporteur = string.IsNullOrWhiteSpace(dto.Transporteur)
            ? (_params.Transporteurs.Length > 0 ? _params.Transporteurs[c.TransporteursEssayes % _params.Transporteurs.Length] : "Purolator")
            : dto.Transporteur.Trim();

        if (!dto.Accepte)
        {
            c.IncrementerTransporteursEssayes();
            await _commandes.UpdateAsync(c, ct);
            await _journal.EnregistrerAsync(c.Numero, Partenaire.Transporteur, DirectionMessage.Entrant, "prise-en-charge-refusee",
                new { transporteur }, ct);

            var suivant = _params.Transporteurs.Length > 0
                ? _params.Transporteurs[c.TransporteursEssayes % _params.Transporteurs.Length]
                : "Postes Canada";
            await _journal.EnregistrerAsync(c.Numero, Partenaire.Transporteur, DirectionMessage.Sortant, "demande-prise-en-charge",
                new { transporteur = suivant, tentative = c.TransporteursEssayes + 1 }, ct);
            return Resultat.Ok(c.ToDto());
        }

        var numeroSuivi = string.IsNullOrWhiteSpace(dto.NumeroSuivi)
            ? $"TRK-{_horloge.GetUtcNow().UtcDateTime:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}"
            : dto.NumeroSuivi.Trim();

        try { c.EnregistrerPriseEnCharge(transporteur, numeroSuivi); }
        catch (DomainException e) { return Resultat<CommandeDto>.Echec(TypeErreur.Conflit, e.Message); }

        await _commandes.UpdateAsync(c, ct);
        await _journal.EnregistrerAsync(c.Numero, Partenaire.Transporteur, DirectionMessage.Entrant, "prise-en-charge-acceptee",
            new { transporteur, numeroSuivi }, ct);
        return Resultat.Ok(c.ToDto());
    }

    public async Task<Resultat<CommandeDto>> EnregistrerExpeditionAsync(string numero, DateTime? datePrevue, CancellationToken ct = default)
    {
        var c = await ChargerAsync(numero, ct);
        if (c is null) return Resultat<CommandeDto>.Echec(TypeErreur.NonTrouve, "Commande introuvable.");
        var (_, maxJours) = Tarification.DelaiJoursOuvrables(c.ModeLivraison);
        var date = datePrevue ?? Tarification.AjouterJoursOuvrables(_horloge.GetUtcNow().UtcDateTime.Date, maxJours);
        try { c.Expedier(date); }
        catch (DomainException e) { return Resultat<CommandeDto>.Echec(TypeErreur.Conflit, e.Message); }

        await _commandes.UpdateAsync(c, ct);
        await _journal.EnregistrerAsync(c.Numero, Partenaire.Transporteur, DirectionMessage.Entrant, "expedie",
            new { transporteur = c.Transporteur, numeroSuivi = c.NumeroSuivi, dateLivraisonPrevue = date.ToString("yyyy-MM-dd") }, ct);

        await _courriel.EnvoyerAsync(new CourrielMessage(c.CourrielClient,
            $"Kipepeo – Votre commande {c.Numero} a été expédiée",
            $"Bonjour {c.NomClient},\n\nVotre commande {c.Numero} a été expédiée via {c.Transporteur}.\n" +
            $"Numéro de suivi : {c.NumeroSuivi}\nDate de livraison prévue : {date:yyyy-MM-dd}.\n\nL'équipe Kipepeo"), ct);
        return Resultat.Ok(c.ToDto());
    }

    public async Task<Resultat<CommandeDto>> EnregistrerEchecLivraisonAsync(string numero, CancellationToken ct = default)
    {
        var c = await ChargerAsync(numero, ct);
        if (c is null) return Resultat<CommandeDto>.Echec(TypeErreur.NonTrouve, "Commande introuvable.");
        int tentative;
        try { tentative = c.EnregistrerEchecLivraison(); }
        catch (DomainException e) { return Resultat<CommandeDto>.Echec(TypeErreur.Conflit, e.Message); }

        await _commandes.UpdateAsync(c, ct);
        await _journal.EnregistrerAsync(c.Numero, Partenaire.Transporteur, DirectionMessage.Entrant, "echec-livraison",
            new { tentative, retourEntrepot = tentative >= 2 }, ct);

        var msg = tentative == 1
            ? $"Bonjour {c.NomClient},\n\nLa livraison de votre commande {c.Numero} n'a pu être effectuée (destinataire absent). Une deuxième tentative aura lieu le jour ouvrable suivant.\n\nL'équipe Kipepeo"
            : $"Bonjour {c.NomClient},\n\nLa deuxième tentative de livraison de votre commande {c.Numero} a échoué. Le colis est retourné à l'entrepôt et un remboursement sera déclenché dès sa réception.\n\nL'équipe Kipepeo";
        await _courriel.EnvoyerAsync(new CourrielMessage(c.CourrielClient, $"Kipepeo – Échec de livraison (tentative {tentative}) – {c.Numero}", msg), ct);
        return Resultat.Ok(c.ToDto());
    }

    public async Task<Resultat<CommandeDto>> EnregistrerLivraisonAsync(string numero, CancellationToken ct = default)
    {
        var c = await ChargerAsync(numero, ct);
        if (c is null) return Resultat<CommandeDto>.Echec(TypeErreur.NonTrouve, "Commande introuvable.");
        try { c.Livrer(); }
        catch (DomainException e) { return Resultat<CommandeDto>.Echec(TypeErreur.Conflit, e.Message); }

        await _commandes.UpdateAsync(c, ct);
        await _journal.EnregistrerAsync(c.Numero, Partenaire.Transporteur, DirectionMessage.Entrant, "livraison-confirmee", null, ct);

        await _courriel.EnvoyerAsync(new CourrielMessage(c.CourrielClient,
            $"Kipepeo – Votre commande {c.Numero} a été livrée",
            $"Bonjour {c.NomClient},\n\nVotre commande {c.Numero} a été livrée avec succès. Merci de votre confiance !\n\nL'équipe Kipepeo"), ct);
        return Resultat.Ok(c.ToDto());
    }

    // ==================== SERVICE DE PAIEMENT ====================

    public async Task<Resultat<CommandeDto>> ConfirmerRemboursementAsync(string numero, CancellationToken ct = default)
    {
        var c = await ChargerAsync(numero, ct);
        if (c is null) return Resultat<CommandeDto>.Echec(TypeErreur.NonTrouve, "Commande introuvable.");
        try { c.TerminerRemboursement(_horloge.GetUtcNow().UtcDateTime); }
        catch (DomainException e) { return Resultat<CommandeDto>.Echec(TypeErreur.Conflit, e.Message); }

        await _commandes.UpdateAsync(c, ct);
        await _journal.EnregistrerAsync(c.Numero, Partenaire.ServicePaiement, DirectionMessage.Entrant, "remboursement-effectue",
            new { montant = c.Remboursement!.Montant, statutCommande = c.Statut.ToString() }, ct);

        await _courriel.EnvoyerAsync(new CourrielMessage(c.CourrielClient,
            $"Kipepeo – Remboursement effectué pour la commande {c.Numero}",
            $"Bonjour {c.NomClient},\n\nUn remboursement de {c.Remboursement.Montant:0.00} $ a été effectué pour votre commande {c.Numero} ({c.Remboursement.Motif}).\n" +
            $"État actuel de la commande : {c.Statut}.\n\nL'équipe Kipepeo"), ct);
        return Resultat.Ok(c.ToDto());
    }

    // ==================== DÉLAI 24 H EXPIRÉ ====================

    public async Task<Resultat<CommandeDto>> ExpirerDelaiReponseAsync(string numero, CancellationToken ct = default)
    {
        var c = await ChargerAsync(numero, ct);
        if (c is null) return Resultat<CommandeDto>.Echec(TypeErreur.NonTrouve, "Commande introuvable.");
        try
        {
            c.ForcerExpirationDelai(_horloge.GetUtcNow().UtcDateTime);
            await AnnulerCommandeExpireeAsync(c, ct);
        }
        catch (DomainException e) { return Resultat<CommandeDto>.Echec(TypeErreur.Conflit, e.Message); }
        return Resultat.Ok(c.ToDto());
    }

    public async Task<int> TraiterDelaisExpiresAsync(CancellationToken ct = default)
    {
        var maintenant = _horloge.GetUtcNow().UtcDateTime;
        var expirees = await _commandes.ListAsync(new CommandesEnAttenteDuClientSpec(maintenant), ct);
        foreach (var c in expirees)
            await AnnulerCommandeExpireeAsync(c, ct);
        return expirees.Count;
    }

    private async Task AnnulerCommandeExpireeAsync(Commande c, CancellationToken ct)
    {
        c.ChoisirAnnulation("Annulation automatique : absence de réponse dans le délai de 24 h");
        await _commandes.UpdateAsync(c, ct);
        await _journal.EnregistrerAsync(c.Numero, Partenaire.Systeme, DirectionMessage.Sortant, "delai-reponse-expire", null, ct);
        await _journal.EnregistrerAsync(c.Numero, Partenaire.Entrepot, DirectionMessage.Sortant, "annulation-commande", new { motif = "delai-24h" }, ct);
        var r = await _paiement.DemanderRemboursementAsync(c.ReferencePaiement, c.Remboursement!.Montant, c.Numero, ct);
        await _journal.EnregistrerAsync(c.Numero, Partenaire.ServicePaiement, DirectionMessage.Sortant, "demande-remboursement",
            new { montant = c.Remboursement.Montant, reference = r.Reference }, ct);
    }
}

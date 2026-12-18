using System.Text;
using System.Text.Json;
using Core.Dtos;
using Core.Entities;
using Core.Interfaces;
using Core.Specifications;
using Core.ValueObjects;
using Microsoft.Extensions.Logging;
using SharedKernel.Interfaces;

namespace Core.Services;

public class ParametresTraitement
{
    /// <summary>Délai accordé au client pour répondre (TP1, 4.2) avant annulation automatique.</summary>
    public int DelaiReponseHeures { get; set; } = 24;
    public string[] Transporteurs { get; set; } = { "Purolator", "Postes Canada", "FedEx" };
}

/// <summary>Journal des messages échangés avec les partenaires, associés à la bonne commande.</summary>
public class JournalPartenaires
{
    private readonly IAsyncRepository<MessagePartenaire> _messages;
    private readonly TimeProvider _horloge;

    public JournalPartenaires(IAsyncRepository<MessagePartenaire> messages, TimeProvider horloge) { _messages = messages; _horloge = horloge; }

    public Task EnregistrerAsync(string numero, Partenaire partenaire, DirectionMessage direction, string type, object? contenu = null, CancellationToken ct = default)
    {
        var json = contenu is null ? "{}" : JsonSerializer.Serialize(contenu, new JsonSerializerOptions { WriteIndented = false, Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping });
        return _messages.AddAsync(new MessagePartenaire(numero, partenaire, direction, type, json, _horloge.GetUtcNow().UtcDateTime), ct);
    }

    public async Task<IReadOnlyList<MessagePartenaireDto>> ListerAsync(string? numero, CancellationToken ct = default) =>
        (await _messages.ListAsync(new MessagesPartenairesSpec(numero), ct))
        .Select(m => new MessagePartenaireDto(m.Id, m.NumeroCommande, m.Partenaire.ToString(), m.Direction.ToString(), m.Type, m.Contenu, m.DateMessage)).ToList();
}

/// <summary>Cas d'utilisation : passage de commande, paiement, suivi et réponse du client.</summary>
public class CommandeService
{
    private readonly IAsyncRepository<Client> _clients;
    private readonly IAsyncRepository<Panier> _paniers;
    private readonly IAsyncRepository<Commande> _commandes;
    private readonly IPaymentService _paiement;
    private readonly IEmailService _courriel;
    private readonly IPublicationXmlService _xml;
    private readonly JournalPartenaires _journal;
    private readonly TimeProvider _horloge;
    private readonly ILogger<CommandeService> _log;

    public CommandeService(IAsyncRepository<Client> clients, IAsyncRepository<Panier> paniers, IAsyncRepository<Commande> commandes,
        IPaymentService paiement, IEmailService courriel, IPublicationXmlService xml, JournalPartenaires journal,
        TimeProvider horloge, ILogger<CommandeService> log)
    {
        _clients = clients; _paniers = paniers; _commandes = commandes; _paiement = paiement; _courriel = courriel;
        _xml = xml; _journal = journal; _horloge = horloge; _log = log;
    }

    private record Contexte(Client Client, Panier Panier, AdresseLivraison Adresse, ModeLivraison Mode, Montants Montants, bool EnregistrerNouvelle, Adresse? NouvelleAdresse);

    // ---------------------------------------------------------------- préparation commune (vérifications avant paiement)
    private async Task<Resultat<Contexte>> PreparerAsync(int clientId, DonneesCommande d, CancellationToken ct)
    {
        if (!Enum.TryParse<ModeLivraison>(d.ModeLivraison, true, out var mode) || !Enum.IsDefined(mode))
            return Resultat<Contexte>.Echec(TypeErreur.Validation, "Mode de livraison invalide (standard ou express).");

        var client = await _clients.FirstOrDefaultAsync(new ClientAvecAdressesSpec(clientId), ct);
        if (client is null) return Resultat<Contexte>.Echec(TypeErreur.NonAutorise, "Compte introuvable.");

        var panier = await _paniers.FirstOrDefaultAsync(new PanierDuClientSpec(clientId), ct);
        if (panier is null || panier.EstVide)
            return Resultat<Contexte>.Echec(TypeErreur.Validation, "Votre panier est vide : impossible de passer une commande.");

        AdresseLivraison adresse; Adresse? nouvelle = null;
        if (d.AdresseId is not null)
        {
            var a = client.ObtenirAdresse(d.AdresseId.Value);
            if (a is null) return Resultat<Contexte>.Echec(TypeErreur.NonTrouve, "L'adresse choisie est introuvable dans votre compte.");
            adresse = new AdresseLivraison(a.Libelle, a.Rue, a.Ville, a.CodePostal, a.Pays);
        }
        else
        {
            var erreurs = new Dictionary<string, string[]>();
            Validation.ValiderAdresse(erreurs, d.NouvelleAdresse, "nouvelleAdresse");
            if (erreurs.Count > 0) return Resultat<Contexte>.Echec(TypeErreur.Validation, "L'adresse de livraison est incomplète.", erreurs);
            nouvelle = new Adresse(d.NouvelleAdresse!.Libelle ?? "Nouvelle adresse", d.NouvelleAdresse.Rue, d.NouvelleAdresse.Ville, d.NouvelleAdresse.CodePostal, d.NouvelleAdresse.Pays);
            adresse = new AdresseLivraison(nouvelle.Libelle, nouvelle.Rue, nouvelle.Ville, nouvelle.CodePostal, nouvelle.Pays);
        }

        // Vérification des quantités disponibles par le serveur, avant le paiement.
        var aCorriger = panier.Lignes.Where(l => l.Produit.Stock < l.Quantite)
            .Select(l => new ArticleACorriger(l.ProduitId, l.Produit.Nom, l.Quantite, l.Produit.Stock)).ToList();
        if (aCorriger.Count > 0)
            return Resultat<Contexte>.Echec(TypeErreur.Conflit,
                "Certains produits ne sont plus disponibles dans les quantités demandées. Modifiez votre panier avant de poursuivre.",
                donnees: aCorriger);

        var montants = Tarification.Calculer(panier.Lignes.Sum(l => l.Produit.Prix * l.Quantite), mode);
        return Resultat.Ok(new Contexte(client, panier, adresse, mode, montants, d.EnregistrerAdresse, nouvelle));
    }

    public async Task<Resultat<Recapitulatif>> ObtenirRecapitulatifAsync(int clientId, DonneesCommande d, CancellationToken ct = default)
    {
        var r = await PreparerAsync(clientId, d, ct);
        if (!r.Succes) return Resultat<Recapitulatif>.Echec(r.Erreur!);
        var c = r.Valeur!;
        return Resultat.Ok(new Recapitulatif(
            c.Panier.ToDto().Lignes,
            new AdresseSaisie(c.Adresse.Libelle, c.Adresse.Rue, c.Adresse.Ville, c.Adresse.CodePostal, c.Adresse.Pays),
            c.Mode.ToString().ToLowerInvariant(), Tarification.LibelleMode(c.Mode), Tarification.LibelleDelai(c.Mode),
            c.Montants.FraisLivraison, c.Montants.SousTotal, c.Montants.Tps, c.Montants.Tvq, c.Montants.Taxes, c.Montants.Total));
    }

    // ---------------------------------------------------------------- paiement et confirmation
    public async Task<Resultat<CommandeDto>> PayerAsync(int clientId, PaiementDto dto, CancellationToken ct = default)
    {
        var maintenant = _horloge.GetUtcNow().UtcDateTime;
        var r = await PreparerAsync(clientId, dto.Donnees, ct);
        if (!r.Succes) return Resultat<CommandeDto>.Echec(r.Erreur!);
        var ctx = r.Valeur!;

        var erreurCarte = Validation.ValiderCarte(dto.Carte, _horloge.GetLocalNow().DateTime);
        if (erreurCarte is not null) return Resultat<CommandeDto>.Echec(TypeErreur.Validation, erreurCarte);

        var paiement = await _paiement.AutoriserAsync(new DemandePaiement(dto.Carte.Titulaire, dto.Carte.Numero, dto.Carte.Expiration,
            dto.Carte.Cvv, dto.Carte.Type, ctx.Montants.Total, "Commande Kipepeo"), ct);
        if (!paiement.Autorise)
            return Resultat<CommandeDto>.Echec(TypeErreur.PaiementRefuse,
                "Paiement refusé par l'émetteur de la carte" + (string.IsNullOrEmpty(paiement.Motif) ? "" : $" ({paiement.Motif})") +
                ". La commande n'a pas été confirmée. Vous pouvez réessayer ou utiliser une autre carte.");

        // Paiement autorisé : une seule commande est confirmée, le stock est décrémenté et le panier vidé (une seule transaction).
        Commande commande;
        try
        {
            var articles = ctx.Panier.Lignes.Select(l => (l.Produit, l.Quantite)).ToList();
            foreach (var (p, q) in articles) p.RetirerDuStock(q);
            var numero = $"KIP-{maintenant:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}";
            commande = Commande.Creer(numero, ctx.Client, ctx.Adresse, ctx.Mode, articles, paiement.Reference, paiement.DerniersChiffres, maintenant);
            if (ctx.EnregistrerNouvelle && ctx.NouvelleAdresse is not null) ctx.Client.AjouterAdresse(ctx.NouvelleAdresse, false);
            ctx.Panier.Vider();
            await _commandes.AddAsync(commande, ct);
        }
        catch
        {
            // Échec après autorisation : on annule l'autorisation en demandant un remboursement.
            await _paiement.DemanderRemboursementAsync(paiement.Reference, ctx.Montants.Total, "ECHEC-ENREGISTREMENT", ct);
            throw;
        }

        await _journal.EnregistrerAsync(commande.Numero, Partenaire.ServicePaiement, DirectionMessage.Entrant, "paiement-autorise",
            new { reference = paiement.Reference, montant = commande.Total, carte = "**** " + paiement.DerniersChiffres }, ct);
        await TransmettreAsync(commande, ct);
        return Resultat.Ok(commande.ToDto());
    }

    /// <summary>Courriel de confirmation + fichier XML de préparation pour l'entrepôt. Une panne ici n'annule pas la commande payée.</summary>
    private async Task TransmettreAsync(Commande c, CancellationToken ct)
    {
        try
        {
            var sb = new StringBuilder();
            sb.AppendLine($"Bonjour {c.NomClient},").AppendLine();
            sb.AppendLine($"Merci pour votre commande ! Elle est confirmée sous le numéro {c.Numero}.").AppendLine();
            foreach (var l in c.Lignes) sb.AppendLine($" - {l.Nom} × {l.Quantite} : {l.SousTotal:0.00} $");
            sb.AppendLine().AppendLine($"Sous-total : {c.SousTotal:0.00} $  |  TPS : {c.Tps:0.00} $  |  TVQ : {c.Tvq:0.00} $");
            sb.AppendLine($"{Tarification.LibelleMode(c.ModeLivraison)} ({Tarification.LibelleDelai(c.ModeLivraison)}) : {c.FraisLivraison:0.00} $");
            sb.AppendLine($"Montant payé : {c.Total:0.00} $").AppendLine();
            sb.AppendLine($"Livraison à : {c.Adresse.Rue}, {c.Adresse.Ville} {c.Adresse.CodePostal}, {c.Adresse.Pays}").AppendLine();
            sb.AppendLine("Vous pouvez suivre votre commande depuis la section « Commandes » du site.").AppendLine().Append("L'équipe Kipepeo");
            await _courriel.EnvoyerAsync(new CourrielMessage(c.CourrielClient, $"Kipepeo – Confirmation de votre commande {c.Numero}", sb.ToString()), ct);
        }
        catch (Exception e) { _log.LogError(e, "Échec de l'envoi du courriel de confirmation de {Numero}", c.Numero); }

        try
        {
            var demande = new DemandePreparation(c.Numero, c.DateCommande, c.ModeLivraison.ToString().ToLowerInvariant(),
                c.Lignes.Select(l => new LignePreparation(l.ProduitId, l.Nom, l.Quantite)).ToList());
            var chemin = await _xml.PublierDemandePreparationAsync(demande, ct);
            await _journal.EnregistrerAsync(c.Numero, Partenaire.Entrepot, DirectionMessage.Sortant, "demande-preparation",
                new { fichier = Path.GetFileName(chemin), produits = c.Lignes.Count }, ct);
        }
        catch (Exception e) { _log.LogError(e, "Échec de la publication XML de {Numero}", c.Numero); }
    }

    // ---------------------------------------------------------------- suivi
    public async Task<IReadOnlyList<CommandeDto>> ListerAsync(int clientId, string? portee, CancellationToken ct = default) =>
        (await _commandes.ListAsync(new CommandesDuClientSpec(clientId, portee?.ToLowerInvariant()), ct)).Select(c => c.ToDto()).ToList();

    public async Task<Resultat<CommandeDto>> ObtenirAsync(int clientId, string numero, CancellationToken ct = default)
    {
        var c = await _commandes.FirstOrDefaultAsync(new CommandeParNumeroSpec(numero), ct);
        return c is null || c.ClientId != clientId ? Resultat<CommandeDto>.Echec(TypeErreur.NonTrouve, "Commande introuvable.") : Resultat.Ok(c.ToDto());
    }

    /// <summary>Choix du client lorsqu'un produit est devenu indisponible : expédition partielle ou annulation complète.</summary>
    public async Task<Resultat<CommandeDto>> RepondreIndisponibiliteAsync(int clientId, string numero, string choix, CancellationToken ct = default)
    {
        var c = await _commandes.FirstOrDefaultAsync(new CommandeParNumeroSpec(numero), ct);
        if (c is null || c.ClientId != clientId) return Resultat<CommandeDto>.Echec(TypeErreur.NonTrouve, "Commande introuvable.");
        try
        {
            switch ((choix ?? "").ToLowerInvariant())
            {
                case "partielle":
                    c.ChoisirExpeditionPartielle(c.CalculerMontantProduitsManquants());
                    break;
                case "annulation":
                    if (!c.ActionRequise) throw new DomainException("Aucun choix n'est attendu pour cette commande.");
                    c.ChoisirAnnulation("Annulation demandée par le client");
                    break;
                default:
                    return Resultat<CommandeDto>.Echec(TypeErreur.Validation, "Choix invalide (partielle ou annulation).");
            }
        }
        catch (DomainException e) { return Resultat<CommandeDto>.Echec(TypeErreur.Conflit, e.Message); }

        await _commandes.UpdateAsync(c, ct);
        await _journal.EnregistrerAsync(c.Numero, Partenaire.Systeme, DirectionMessage.Entrant, "choix-client", new { choix = c.Resolution.ToString() }, ct);
        if (c.Resolution == ResolutionIndisponibilite.Partielle)
            await _journal.EnregistrerAsync(c.Numero, Partenaire.Entrepot, DirectionMessage.Sortant, "poursuivre-preparation", new { produitsDisponiblesSeulement = true }, ct);
        else
            await _journal.EnregistrerAsync(c.Numero, Partenaire.Entrepot, DirectionMessage.Sortant, "annulation-commande", new { motif = "client" }, ct);
        var ref_ = await _paiement.DemanderRemboursementAsync(c.ReferencePaiement, c.Remboursement!.Montant, c.Numero, ct);
        await _journal.EnregistrerAsync(c.Numero, Partenaire.ServicePaiement, DirectionMessage.Sortant, "demande-remboursement",
            new { montant = c.Remboursement.Montant, reference = ref_.Reference }, ct);
        return Resultat.Ok(c.ToDto());
    }
}

using Core.ValueObjects;
using SharedKernel;
using SharedKernel.Interfaces;

namespace Core.Entities;

/// <summary>
/// Racine d'agrégat « Commande ». Porte la machine à états du processus de traitement (TP1, section 4.2) :
/// Confirmée → En préparation → Expédiée → Livrée, ou Annulée (après remboursement).
/// </summary>
public class Commande : BaseEntity, IAggregateRoot
{
    private readonly List<LigneCommande> _lignes = new();

    private Commande() { }

    public string Numero { get; private set; } = string.Empty;
    public int ClientId { get; private set; }
    public string NomClient { get; private set; } = string.Empty;
    public string CourrielClient { get; private set; } = string.Empty;
    public DateTime DateCommande { get; private set; }
    public StatutCommande Statut { get; private set; }
    public ModeLivraison ModeLivraison { get; private set; }
    public decimal SousTotal { get; private set; }
    public decimal Tps { get; private set; }
    public decimal Tvq { get; private set; }
    public decimal FraisLivraison { get; private set; }
    public decimal Total { get; private set; }
    public AdresseLivraison Adresse { get; private set; } = null!;
    public string ReferencePaiement { get; private set; } = string.Empty;
    public string CarteDerniersChiffres { get; private set; } = string.Empty;
    public IReadOnlyCollection<LigneCommande> Lignes => _lignes.AsReadOnly();

    // Processus de traitement
    public bool PretePourExpedition { get; private set; }
    public int TransporteursEssayes { get; private set; }
    public string? Transporteur { get; private set; }
    public string? NumeroSuivi { get; private set; }
    public DateTime? DateLivraisonPrevue { get; private set; }
    public int TentativesLivraison { get; private set; }
    public DateTime? DelaiReponseJusqua { get; private set; }
    public ResolutionIndisponibilite? Resolution { get; private set; }
    public Remboursement? Remboursement { get; private set; }

    public bool ActionRequise =>
        Resolution is null && DelaiReponseJusqua is not null && _lignes.Any(l => l.Indisponible);

    public static Commande Creer(string numero, Client client, AdresseLivraison adresse, ModeLivraison mode,
        IEnumerable<(Produit produit, int quantite)> articles, string referencePaiement, string derniersChiffres, DateTime maintenant)
    {
        var commande = new Commande
        {
            Numero = numero,
            ClientId = client.Id,
            NomClient = client.Nom,
            CourrielClient = client.Courriel,
            DateCommande = maintenant,
            Statut = StatutCommande.Confirmee,
            ModeLivraison = mode,
            Adresse = adresse,
            ReferencePaiement = referencePaiement,
            CarteDerniersChiffres = derniersChiffres
        };
        foreach (var (produit, quantite) in articles)
            commande._lignes.Add(new LigneCommande(produit.Id, produit.Nom, produit.Prix, quantite));
        if (commande._lignes.Count == 0) throw new DomainException("Une commande doit contenir au moins un produit.");

        var montants = Tarification.Calculer(commande._lignes.Sum(l => l.SousTotal), mode);
        commande.SousTotal = montants.SousTotal;
        commande.Tps = montants.Tps;
        commande.Tvq = montants.Tvq;
        commande.FraisLivraison = montants.FraisLivraison;
        commande.Total = montants.Total;
        return commande;
    }

    // ---------- Entrepôt ----------
    public void DemarrerPreparation()
    {
        if (Statut == StatutCommande.EnPreparation) return;
        ExigerStatut("démarrer la préparation", StatutCommande.Confirmee);
        Statut = StatutCommande.EnPreparation;
    }

    public void TerminerPreparation()
    {
        ExigerStatut("terminer la préparation", StatutCommande.Confirmee, StatutCommande.EnPreparation);
        if (ActionRequise) throw new DomainException("La commande attend la réponse du client sur les produits indisponibles.");
        if (Resolution == ResolutionIndisponibilite.Annulation) throw new DomainException("La commande est en cours d'annulation.");
        Statut = StatutCommande.EnPreparation;
        PretePourExpedition = true;
    }

    public void SignalerProduitsIndisponibles(IReadOnlyCollection<int> produitIds, DateTime maintenant, int delaiHeures)
    {
        ExigerStatut("signaler des produits indisponibles", StatutCommande.Confirmee, StatutCommande.EnPreparation);
        if (Resolution is not null) throw new DomainException("Le client a déjà répondu pour cette commande.");
        var concernees = _lignes.Where(l => produitIds.Contains(l.ProduitId)).ToList();
        if (concernees.Count == 0) throw new DomainException("Aucun des produits indiqués ne fait partie de la commande.");
        foreach (var l in concernees) l.MarquerIndisponible();
        Statut = StatutCommande.EnPreparation;
        DelaiReponseJusqua = maintenant.AddHours(delaiHeures);
    }

    // ---------- Réponse du client (ou expiration du délai de 24 h) ----------
    public void ChoisirExpeditionPartielle(decimal montantRembourse)
    {
        if (!ActionRequise) throw new DomainException("Aucun choix n'est attendu pour cette commande.");
        if (_lignes.All(l => l.Indisponible))
        {
            ChoisirAnnulation("Tous les produits sont indisponibles.");
            return;
        }
        Resolution = ResolutionIndisponibilite.Partielle;
        DelaiReponseJusqua = null;
        foreach (var l in _lignes.Where(l => l.Indisponible)) l.MarquerRembourse();
        Remboursement = new Remboursement(montantRembourse, "Produits indisponibles (expédition partielle)");
        PretePourExpedition = false;
    }

    public void ChoisirAnnulation(string motif)
    {
        if (Statut is StatutCommande.Annulee or StatutCommande.Livree)
            throw new DomainException("La commande ne peut plus être annulée.");
        if (Resolution == ResolutionIndisponibilite.Annulation) return;
        Resolution = ResolutionIndisponibilite.Annulation;
        DelaiReponseJusqua = null;
        PretePourExpedition = false;
        Remboursement = new Remboursement(Total, motif);
    }

    public bool DelaiReponseExpire(DateTime maintenant) => ActionRequise && DelaiReponseJusqua <= maintenant;

    public void ForcerExpirationDelai(DateTime maintenant)
    {
        if (!ActionRequise) throw new DomainException("Aucun délai de réponse n'est en cours pour cette commande.");
        DelaiReponseJusqua = maintenant.AddSeconds(-1);
    }

    // ---------- Livraison ----------
    public bool IncrementerTransporteursEssayes() { TransporteursEssayes++; return true; }

    public void EnregistrerPriseEnCharge(string transporteur, string numeroSuivi)
    {
        if (!PretePourExpedition) throw new DomainException("La commande n'est pas prête à être expédiée.");
        if (NumeroSuivi is not null) throw new DomainException("Une entreprise de livraison a déjà pris la commande en charge.");
        Transporteur = transporteur;
        NumeroSuivi = numeroSuivi;
    }

    public void Expedier(DateTime dateLivraisonPrevue)
    {
        ExigerStatut("expédier", StatutCommande.EnPreparation);
        if (NumeroSuivi is null) throw new DomainException("Aucune entreprise de livraison n'a encore pris la commande en charge.");
        Statut = StatutCommande.Expediee;
        DateLivraisonPrevue = dateLivraisonPrevue;
    }

    public int EnregistrerEchecLivraison()
    {
        ExigerStatut("enregistrer un échec de livraison", StatutCommande.Expediee);
        if (TentativesLivraison >= 2) throw new DomainException("Les deux tentatives de livraison ont déjà échoué.");
        return ++TentativesLivraison;
    }

    public void Livrer()
    {
        ExigerStatut("livrer", StatutCommande.Expediee);
        Statut = StatutCommande.Livree;
    }

    public void RetournerColisALEntrepot()
    {
        ExigerStatut("enregistrer le retour du colis", StatutCommande.Expediee);
        if (TentativesLivraison < 2) throw new DomainException("Le colis n'est retourné qu'après l'échec de la deuxième tentative.");
        ChoisirAnnulation("Échec de la livraison (colis retourné à l'entrepôt)");
    }

    // ---------- Paiement ----------
    public void TerminerRemboursement(DateTime maintenant)
    {
        if (Remboursement is null) throw new DomainException("Aucun remboursement n'est en cours pour cette commande.");
        if (Remboursement.Statut == StatutRemboursement.Effectue) return;
        Remboursement.MarquerEffectue(maintenant);
        if (Resolution == ResolutionIndisponibilite.Annulation) Statut = StatutCommande.Annulee;
    }

    public decimal CalculerMontantProduitsManquants() =>
        Tarification.MontantAvecTaxes(_lignes.Where(l => l.Indisponible).Sum(l => l.SousTotal));

    private void ExigerStatut(string action, params StatutCommande[] permis)
    {
        if (!permis.Contains(Statut))
            throw new DomainException($"Impossible de {action} : la commande est à l'état « {Statut} ».");
    }
}

public class LigneCommande : BaseEntity
{
    private LigneCommande() { }

    public LigneCommande(int produitId, string nom, decimal prixUnitaire, int quantite)
    {
        ProduitId = produitId;
        Nom = nom;
        PrixUnitaire = prixUnitaire;
        Quantite = quantite;
    }

    public int CommandeId { get; private set; }
    public int ProduitId { get; private set; }
    public string Nom { get; private set; } = string.Empty;
    public decimal PrixUnitaire { get; private set; }
    public int Quantite { get; private set; }
    public bool Indisponible { get; private set; }
    public bool Rembourse { get; private set; }

    public decimal SousTotal => PrixUnitaire * Quantite;

    public void MarquerIndisponible() => Indisponible = true;
    public void MarquerRembourse() => Rembourse = true;
}

/// <summary>Remboursement associé à une commande (partiel ou total). Mappé dans la table Commandes.</summary>
public class Remboursement
{
    private Remboursement() { }

    public Remboursement(decimal montant, string motif)
    {
        Montant = montant;
        Motif = motif;
        Statut = StatutRemboursement.EnCours;
    }

    public decimal Montant { get; private set; }
    public string Motif { get; private set; } = string.Empty;
    public StatutRemboursement Statut { get; private set; }
    public DateTime? DateEffectue { get; private set; }

    public void MarquerEffectue(DateTime maintenant)
    {
        Statut = StatutRemboursement.Effectue;
        DateEffectue = maintenant;
    }
}

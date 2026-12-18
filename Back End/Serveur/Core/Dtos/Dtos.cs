using Core.Entities;

namespace Core.Dtos;

public record AdresseDto(int Id, string Libelle, string Rue, string Ville, string CodePostal, string Pays, bool EstPrincipale);

public record AdresseSaisie(string? Libelle, string Rue, string Ville, string CodePostal, string? Pays);

public record AdresseModification(string? Libelle, string Rue, string Ville, string CodePostal, string? Pays, bool EstPrincipale);

public record ClientDto(int Id, string Nom, string Courriel, string Telephone, IReadOnlyList<AdresseDto> Adresses);

public record AuthReponse(string Token, ClientDto Client);

public record InscriptionDto(string Nom, string Courriel, string MotDePasse, string Telephone, AdresseSaisie Adresse);

public record ConnexionDto(string Courriel, string MotDePasse);

public record ModificationProfilDto(string Nom, string Courriel, string Telephone, string? MotDePasse);

public record CategorieDto(string Nom, string Icone, IReadOnlyList<string> SousCategories);

public record ProduitDto(int Id, string Nom, string Description, decimal Prix, string ImageUrl, string Categorie,
    string SousCategorie, string? Marque, decimal Note, int Stock, string Disponibilite);

public record PagedProduits(IReadOnlyList<ProduitDto> Items, int Total, int Page, int Taille);

public record LignePanierDto(int ProduitId, string Nom, string ImageUrl, decimal PrixUnitaire, int Quantite, decimal SousTotal, int StockDisponible);

public record PanierDto(IReadOnlyList<LignePanierDto> Lignes, decimal SousTotal, decimal Tps, decimal Tvq, decimal Taxes, decimal TotalAvantLivraison);

public record LigneFusion(int ProduitId, int Quantite);

public record FusionPanierDto(IReadOnlyList<LigneFusion> Lignes);

public record LignePanierSaisie(int ProduitId, int Quantite);

public record QuantiteDto(int Quantite);

public record ArticleACorriger(int ProduitId, string Nom, int QuantiteDemandee, int QuantiteDisponible);

public record DonneesCommande(int? AdresseId, AdresseSaisie? NouvelleAdresse, bool EnregistrerAdresse, string ModeLivraison);

public record CarteSaisie(string Titulaire, string Numero, string Expiration, string Cvv, string Type);

public record PaiementDto(int? AdresseId, AdresseSaisie? NouvelleAdresse, bool EnregistrerAdresse, string ModeLivraison, CarteSaisie Carte)
{
    public DonneesCommande Donnees => new(AdresseId, NouvelleAdresse, EnregistrerAdresse, ModeLivraison);
}

public record Recapitulatif(IReadOnlyList<LignePanierDto> Lignes, AdresseSaisie Adresse, string ModeLivraison, string LibelleLivraison,
    string DelaiLivraison, decimal FraisLivraison, decimal SousTotal, decimal Tps, decimal Tvq, decimal Taxes, decimal Total);

public record LigneCommandeDto(int ProduitId, string Nom, decimal PrixUnitaire, int Quantite, decimal SousTotal, bool Indisponible, bool Rembourse);

public record RemboursementDto(decimal Montant, string Statut, string Motif);

public record CommandeDto(string Numero, DateTime Date, string Statut, decimal SousTotal, decimal Tps, decimal Tvq, decimal FraisLivraison,
    decimal Total, string ModeLivraison, string LibelleLivraison, string DelaiLivraison, AdresseSaisie Adresse,
    IReadOnlyList<LigneCommandeDto> Lignes, string? NumeroSuivi, string? Transporteur, DateTime? DateLivraisonPrevue,
    bool ActionRequise, DateTime? DelaiReponseJusqua, string? Resolution, RemboursementDto? Remboursement, string CourrielConfirmation);

public record ResolutionDto(string Choix);

// ---- Simulateur de partenaires ----
public record ProduitsIndisponiblesDto(IReadOnlyList<int> ProduitIds);

public record PriseEnChargeDto(bool Accepte, string? Transporteur, string? NumeroSuivi);

public record ExpeditionDto(DateTime? DateLivraisonPrevue);

public record MessagePartenaireDto(int Id, string NumeroCommande, string Partenaire, string Direction, string Type, string Contenu, DateTime Date);

public record CommandeSimulateurDto(string Numero, string Statut, string Client, decimal Total, string? NumeroSuivi, bool ActionRequise,
    bool PretePourExpedition, int TentativesLivraison, string? Remboursement);

public static class Mappeurs
{
    public static AdresseDto ToDto(this Adresse a) => new(a.Id, a.Libelle, a.Rue, a.Ville, a.CodePostal, a.Pays, a.EstPrincipale);

    public static ClientDto ToDto(this Client c) => new(c.Id, c.Nom, c.Courriel, c.Telephone,
        c.Adresses.OrderByDescending(a => a.EstPrincipale).ThenBy(a => a.Id).Select(a => a.ToDto()).ToList());

    public static ProduitDto ToDto(this Produit p) => new(p.Id, p.Nom, p.Description, p.Prix, p.ImageUrl, p.Categorie?.Nom ?? "",
        p.SousCategorie?.Nom ?? "", p.Marque, p.Note, p.Stock, p.Disponibilite);

    public static LignePanierDto ToDto(this LignePanier l) => new(l.ProduitId, l.Produit.Nom, l.Produit.ImageUrl, l.Produit.Prix,
        l.Quantite, Math.Round(l.Produit.Prix * l.Quantite, 2), l.Produit.Stock);

    public static PanierDto ToDto(this Panier panier)
    {
        var lignes = panier.Lignes.OrderBy(l => l.Id).Select(l => l.ToDto()).ToList();
        var m = Tarification.Calculer(lignes.Sum(l => l.SousTotal), null);
        return new PanierDto(lignes, m.SousTotal, m.Tps, m.Tvq, m.Taxes, m.TotalAvantLivraison);
    }

    public static CommandeDto ToDto(this Commande c) => new(
        c.Numero, c.DateCommande, c.Statut.ToString(), c.SousTotal, c.Tps, c.Tvq, c.FraisLivraison, c.Total,
        c.ModeLivraison.ToString().ToLowerInvariant(), Tarification.LibelleMode(c.ModeLivraison), Tarification.LibelleDelai(c.ModeLivraison),
        new AdresseSaisie(c.Adresse.Libelle, c.Adresse.Rue, c.Adresse.Ville, c.Adresse.CodePostal, c.Adresse.Pays),
        c.Lignes.OrderBy(l => l.Id).Select(l => new LigneCommandeDto(l.ProduitId, l.Nom, l.PrixUnitaire, l.Quantite, l.SousTotal, l.Indisponible, l.Rembourse)).ToList(),
        c.NumeroSuivi, c.Transporteur, c.DateLivraisonPrevue, c.ActionRequise, c.DelaiReponseJusqua, c.Resolution?.ToString(),
        c.Remboursement is null ? null : new RemboursementDto(c.Remboursement.Montant, c.Remboursement.Statut.ToString(), c.Remboursement.Motif),
        c.CourrielClient);
}

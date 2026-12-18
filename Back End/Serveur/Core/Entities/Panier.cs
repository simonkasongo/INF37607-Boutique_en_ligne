using SharedKernel;
using SharedKernel.Interfaces;

namespace Core.Entities;

/// <summary>Racine d'agrégat : le panier actif (unique) d'un compte.</summary>
public class Panier : BaseEntity, IAggregateRoot
{
    private readonly List<LignePanier> _lignes = new();

    private Panier() { }

    public Panier(int clientId) => ClientId = clientId;

    public int ClientId { get; private set; }
    public IReadOnlyCollection<LignePanier> Lignes => _lignes.AsReadOnly();
    public byte[] RowVersion { get; private set; } = Array.Empty<byte>();

    public bool EstVide => _lignes.Count == 0;

    public LignePanier? ObtenirLigne(int produitId) => _lignes.FirstOrDefault(l => l.ProduitId == produitId);

    /// <summary>Ajoute (ou additionne) une quantité pour un produit.</summary>
    public void Ajouter(int produitId, int quantite)
    {
        if (quantite <= 0) throw new DomainException("La quantité doit être supérieure à zéro.");
        var ligne = ObtenirLigne(produitId);
        if (ligne is null) _lignes.Add(new LignePanier(produitId, quantite));
        else ligne.DefinirQuantite(ligne.Quantite + quantite);
    }

    public bool ModifierQuantite(int produitId, int quantite)
    {
        var ligne = ObtenirLigne(produitId);
        if (ligne is null) return false;
        if (quantite <= 0) _lignes.Remove(ligne);
        else ligne.DefinirQuantite(quantite);
        return true;
    }

    public bool Retirer(int produitId)
    {
        var ligne = ObtenirLigne(produitId);
        return ligne is not null && _lignes.Remove(ligne);
    }

    public void Vider() => _lignes.Clear();
}

public class LignePanier : BaseEntity
{
    private LignePanier() { }

    public LignePanier(int produitId, int quantite)
    {
        ProduitId = produitId;
        Quantite = quantite;
    }

    public int PanierId { get; private set; }
    public int ProduitId { get; private set; }
    public Produit Produit { get; private set; } = null!;
    public int Quantite { get; private set; }

    public decimal SousTotal => Produit is null ? 0m : Produit.Prix * Quantite;

    public void DefinirQuantite(int quantite) => Quantite = quantite;
}

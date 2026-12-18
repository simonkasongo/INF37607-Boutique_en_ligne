using SharedKernel;
using SharedKernel.Interfaces;

namespace Core.Entities;

/// <summary>Rayon du catalogue (agrégat) et ses sous-catégories.</summary>
public class Categorie : BaseEntity, IAggregateRoot
{
    private readonly List<SousCategorie> _sousCategories = new();

    private Categorie() { }

    public Categorie(string nom, string icone, IEnumerable<string> sousCategories)
    {
        Nom = nom;
        Icone = icone;
        foreach (var s in sousCategories) _sousCategories.Add(new SousCategorie(s));
    }

    public string Nom { get; private set; } = string.Empty;
    public string Icone { get; private set; } = string.Empty;
    public IReadOnlyCollection<SousCategorie> SousCategories => _sousCategories.AsReadOnly();
}

public class SousCategorie : BaseEntity
{
    private SousCategorie() { }
    public SousCategorie(string nom) => Nom = nom;

    public int CategorieId { get; private set; }
    public string Nom { get; private set; } = string.Empty;
}

public class Produit : BaseEntity, IAggregateRoot
{
    public const int SeuilStockFaible = 5;

    private Produit() { }

    public Produit(string reference, string nom, string description, decimal prix, string imageUrl, string? marque,
        decimal note, int stock, int categorieId, int sousCategorieId)
    {
        Reference = reference;
        Nom = nom;
        Description = description;
        Prix = prix;
        ImageUrl = imageUrl;
        Marque = marque;
        Note = note;
        Stock = stock;
        CategorieId = categorieId;
        SousCategorieId = sousCategorieId;
    }

    public string Reference { get; private set; } = string.Empty;
    public string Nom { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public decimal Prix { get; private set; }
    public string ImageUrl { get; private set; } = string.Empty;
    public string? Marque { get; private set; }
    public decimal Note { get; private set; }
    public int Stock { get; private set; }
    public int CategorieId { get; private set; }
    public Categorie Categorie { get; private set; } = null!;
    public int SousCategorieId { get; private set; }
    public SousCategorie SousCategorie { get; private set; } = null!;
    public byte[] RowVersion { get; private set; } = Array.Empty<byte>();

    public string Disponibilite => Stock <= 0 ? "Epuise" : Stock <= SeuilStockFaible ? "StockFaible" : "EnStock";

    public bool EstDisponible(int quantite) => quantite > 0 && Stock >= quantite;

    /// <summary>Retire du stock les unités vendues (appelé à la confirmation d'une commande).</summary>
    public void RetirerDuStock(int quantite)
    {
        if (quantite <= 0) throw new DomainException("La quantité doit être positive.");
        if (Stock < quantite) throw new DomainException($"Stock insuffisant pour « {Nom} ».");
        Stock -= quantite;
    }
}

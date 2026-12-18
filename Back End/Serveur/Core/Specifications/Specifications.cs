using Core.Entities;
using SharedKernel;

namespace Core.Specifications;

public class ProduitsFiltresSpec : BaseSpecification<Produit>
{
    /// <param name="paginer">false pour compter (sans pagination ni tri).</param>
    public ProduitsFiltresSpec(string? q, string? categorie, string? sousCategorie, string? tri = null, int page = 1, int taille = 24, bool paginer = true)
    {
        var mots = (q ?? string.Empty).Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        var cat = string.IsNullOrWhiteSpace(categorie) || categorie == "Toutes" ? null : categorie;
        var sub = string.IsNullOrWhiteSpace(sousCategorie) || sousCategorie == "Toutes" ? null : sousCategorie;

        // Jusqu'à trois mots-clés, tous requis (ET) ; chaque mot est cherché dans le nom, la description, la marque ou la sous-catégorie.
        string? m1 = mots.Length > 0 ? mots[0] : null;
        string? m2 = mots.Length > 1 ? mots[1] : null;
        string? m3 = mots.Length > 2 ? mots[2] : null;

        AddCriteria(p =>
            (cat == null || p.Categorie.Nom == cat) &&
            (sub == null || p.SousCategorie.Nom == sub) &&
            (m1 == null || p.Nom.Contains(m1) || p.Description.Contains(m1) || (p.Marque != null && p.Marque.Contains(m1)) || p.SousCategorie.Nom.Contains(m1)) &&
            (m2 == null || p.Nom.Contains(m2) || p.Description.Contains(m2) || (p.Marque != null && p.Marque.Contains(m2)) || p.SousCategorie.Nom.Contains(m2)) &&
            (m3 == null || p.Nom.Contains(m3) || p.Description.Contains(m3) || (p.Marque != null && p.Marque.Contains(m3)) || p.SousCategorie.Nom.Contains(m3)));
        AddInclude(p => p.Categorie);
        AddInclude(p => p.SousCategorie);
        if (!paginer) return;
        switch (tri)
        {
            case "prixAsc": ApplyOrderBy(p => p.Prix); break;
            case "prixDesc": ApplyOrderByDescending(p => p.Prix); break;
            case "note": ApplyOrderByDescending(p => p.Note); break;
            default: ApplyOrderBy(p => p.Id); break;
        }
        ApplyPaging((Math.Max(page, 1) - 1) * taille, taille);
    }
}

public class ProduitParIdSpec : BaseSpecification<Produit>
{
    public ProduitParIdSpec(int id) : base(p => p.Id == id)
    {
        AddInclude(p => p.Categorie);
        AddInclude(p => p.SousCategorie);
    }
}

public class ProduitsParIdsSpec : BaseSpecification<Produit>
{
    public ProduitsParIdsSpec(IReadOnlyCollection<int> ids) : base(p => ids.Contains(p.Id)) { }
}

public class CategoriesAvecSousCategoriesSpec : BaseSpecification<Categorie>
{
    public CategoriesAvecSousCategoriesSpec()
    {
        AddInclude(c => c.SousCategories);
        ApplyOrderBy(c => c.Id);
    }
}

public class ClientParCourrielSpec : BaseSpecification<Client>
{
    public ClientParCourrielSpec(string courriel) : base(c => c.Courriel == courriel.Trim().ToLower())
    {
        AddInclude(c => c.Adresses);
    }
}

public class ClientAvecAdressesSpec : BaseSpecification<Client>
{
    public ClientAvecAdressesSpec(int clientId) : base(c => c.Id == clientId)
    {
        AddInclude(c => c.Adresses);
    }
}

public class PanierDuClientSpec : BaseSpecification<Panier>
{
    public PanierDuClientSpec(int clientId) : base(p => p.ClientId == clientId)
    {
        AddInclude("Lignes.Produit");
    }
}

public class CommandesDuClientSpec : BaseSpecification<Commande>
{
    public CommandesDuClientSpec(int clientId, string? portee) : base(c => c.ClientId == clientId)
    {
        if (portee == "encours")
            AddCriteria(c => c.ClientId == clientId && c.Statut != StatutCommande.Livree && c.Statut != StatutCommande.Annulee);
        else if (portee == "historique")
            AddCriteria(c => c.ClientId == clientId && (c.Statut == StatutCommande.Livree || c.Statut == StatutCommande.Annulee));
        AddInclude(c => c.Lignes);
        ApplyOrderByDescending(c => c.DateCommande);
    }
}

public class CommandeParNumeroSpec : BaseSpecification<Commande>
{
    public CommandeParNumeroSpec(string numero) : base(c => c.Numero == numero)
    {
        AddInclude(c => c.Lignes);
    }
}

public class CommandesEnAttenteDuClientSpec : BaseSpecification<Commande>
{
    public CommandesEnAttenteDuClientSpec(DateTime maintenant)
        : base(c => c.DelaiReponseJusqua != null && c.DelaiReponseJusqua <= maintenant && c.Resolution == null)
    {
        AddInclude(c => c.Lignes);
    }
}

public class ToutesLesCommandesSpec : BaseSpecification<Commande>
{
    public ToutesLesCommandesSpec()
    {
        AddInclude(c => c.Lignes);
        ApplyOrderByDescending(c => c.DateCommande);
    }
}

public class MessagesPartenairesSpec : BaseSpecification<MessagePartenaire>
{
    public MessagesPartenairesSpec(string? numero)
    {
        if (!string.IsNullOrWhiteSpace(numero)) AddCriteria(m => m.NumeroCommande == numero);
        ApplyOrderByDescending(m => m.Id);
    }
}

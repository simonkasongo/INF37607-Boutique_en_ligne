using SharedKernel;

namespace Core.Entities;

public class Adresse : BaseEntity
{
    private Adresse() { }

    public Adresse(string? libelle, string rue, string ville, string codePostal, string? pays)
    {
        Modifier(libelle, rue, ville, codePostal, pays);
    }

    public int ClientId { get; private set; }
    public string Libelle { get; private set; } = string.Empty;
    public string Rue { get; private set; } = string.Empty;
    public string Ville { get; private set; } = string.Empty;
    public string CodePostal { get; private set; } = string.Empty;
    public string Pays { get; private set; } = "Canada";
    public bool EstPrincipale { get; private set; }

    public void Modifier(string? libelle, string rue, string ville, string codePostal, string? pays)
    {
        Libelle = string.IsNullOrWhiteSpace(libelle) ? "Adresse" : libelle.Trim();
        Rue = rue.Trim();
        Ville = ville.Trim();
        CodePostal = codePostal.Trim().ToUpperInvariant();
        Pays = string.IsNullOrWhiteSpace(pays) ? "Canada" : pays.Trim();
    }

    public void DefinirPrincipale(bool valeur) => EstPrincipale = valeur;
}

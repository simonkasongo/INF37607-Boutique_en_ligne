using SharedKernel;

namespace Core.ValueObjects;

/// <summary>Adresse figée au moment de la commande (objet-valeur, comparée par ses valeurs).</summary>
public class AdresseLivraison : ValueObject
{
    private AdresseLivraison() { }

    public AdresseLivraison(string libelle, string rue, string ville, string codePostal, string pays)
    {
        Libelle = libelle;
        Rue = rue;
        Ville = ville;
        CodePostal = codePostal;
        Pays = pays;
    }

    public string Libelle { get; private set; } = string.Empty;
    public string Rue { get; private set; } = string.Empty;
    public string Ville { get; private set; } = string.Empty;
    public string CodePostal { get; private set; } = string.Empty;
    public string Pays { get; private set; } = string.Empty;
}

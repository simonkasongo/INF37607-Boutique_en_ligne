using SharedKernel;
using SharedKernel.Interfaces;

namespace Core.Entities;

/// <summary>Racine d'agrégat : un compte client et son carnet d'adresses.</summary>
public class Client : BaseEntity, IAggregateRoot
{
    private readonly List<Adresse> _adresses = new();

    private Client() { }

    public Client(string nom, string courriel, string motDePasseHash, string telephone, Adresse adressePrincipale)
    {
        Nom = nom.Trim();
        Courriel = NormaliserCourriel(courriel);
        MotDePasseHash = motDePasseHash;
        Telephone = telephone.Trim();
        adressePrincipale.DefinirPrincipale(true);
        _adresses.Add(adressePrincipale);
    }

    public string Nom { get; private set; } = string.Empty;
    public string Courriel { get; private set; } = string.Empty;
    public string MotDePasseHash { get; private set; } = string.Empty;
    public string Telephone { get; private set; } = string.Empty;
    public IReadOnlyCollection<Adresse> Adresses => _adresses.AsReadOnly();

    public static string NormaliserCourriel(string courriel) => courriel.Trim().ToLowerInvariant();

    public void ModifierProfil(string nom, string courriel, string telephone, string? nouveauHash)
    {
        Nom = nom.Trim();
        Courriel = NormaliserCourriel(courriel);
        Telephone = telephone.Trim();
        if (!string.IsNullOrEmpty(nouveauHash)) MotDePasseHash = nouveauHash;
    }

    public Adresse? ObtenirAdresse(int adresseId) => _adresses.FirstOrDefault(a => a.Id == adresseId);

    public Adresse AjouterAdresse(Adresse adresse, bool principale)
    {
        if (principale || _adresses.Count == 0)
        {
            foreach (var a in _adresses) a.DefinirPrincipale(false);
            adresse.DefinirPrincipale(true);
        }
        _adresses.Add(adresse);
        return adresse;
    }

    public bool ModifierAdresse(int adresseId, string? libelle, string rue, string ville, string codePostal, string? pays, bool principale)
    {
        var adresse = ObtenirAdresse(adresseId);
        if (adresse is null) return false;
        adresse.Modifier(libelle, rue, ville, codePostal, pays);
        if (principale)
        {
            foreach (var a in _adresses) a.DefinirPrincipale(a.Id == adresseId);
        }
        return true;
    }

    /// <summary>Supprime une adresse; si c'était la principale, une autre est promue automatiquement.</summary>
    public bool SupprimerAdresse(int adresseId)
    {
        var adresse = ObtenirAdresse(adresseId);
        if (adresse is null) return false;
        if (_adresses.Count <= 1)
            throw new DomainException("Le compte doit conserver au moins une adresse de livraison.");
        _adresses.Remove(adresse);
        if (adresse.EstPrincipale) _adresses[0].DefinirPrincipale(true);
        return true;
    }
}

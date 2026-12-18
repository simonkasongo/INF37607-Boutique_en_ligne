using System.Net.Mail;
using System.Text.RegularExpressions;
using Core.Dtos;
using Core.Entities;
using Core.Interfaces;
using Core.Specifications;
using SharedKernel.Interfaces;

namespace Core.Services;

internal static class Validation
{
    public static bool CourrielValide(string? c)
    {
        if (string.IsNullOrWhiteSpace(c)) return false;
        try { var a = new MailAddress(c.Trim()); return a.Address == c.Trim() && c.Contains('.'); }
        catch { return false; }
    }

    public static void Exiger(IDictionary<string, string[]> erreurs, bool condition, string champ, string message)
    {
        if (!condition) erreurs[champ] = new[] { message };
    }

    public static void ValiderAdresse(IDictionary<string, string[]> erreurs, AdresseSaisie? a, string prefixe = "adresse")
    {
        if (a is null) { erreurs[prefixe] = new[] { "L'adresse est obligatoire." }; return; }
        Exiger(erreurs, !string.IsNullOrWhiteSpace(a.Rue), $"{prefixe}.rue", "La rue est obligatoire.");
        Exiger(erreurs, !string.IsNullOrWhiteSpace(a.Ville), $"{prefixe}.ville", "La ville est obligatoire.");
        Exiger(erreurs, !string.IsNullOrWhiteSpace(a.CodePostal), $"{prefixe}.codePostal", "Le code postal est obligatoire.");
    }

    public static bool Luhn(string chiffres)
    {
        int somme = 0; bool doubler = false;
        for (int i = chiffres.Length - 1; i >= 0; i--)
        {
            int n = chiffres[i] - '0';
            if (doubler) { n *= 2; if (n > 9) n -= 9; }
            somme += n; doubler = !doubler;
        }
        return somme % 10 == 0;
    }

    public static string? ValiderCarte(CarteSaisie? c, DateTime maintenant)
    {
        if (c is null || string.IsNullOrWhiteSpace(c.Titulaire)) return "Veuillez indiquer le titulaire de la carte.";
        var chiffres = Regex.Replace(c.Numero ?? "", @"[\s-]+", "");
        if (!Regex.IsMatch(chiffres, @"^\d{13,19}$") || !Luhn(chiffres)) return "Numéro de carte invalide.";
        var m = Regex.Match((c.Expiration ?? "").Trim(), @"^(\d{2})/(\d{2})$");
        if (!m.Success || int.Parse(m.Groups[1].Value) is < 1 or > 12) return "Date d'expiration invalide (format MM/AA).";
        var fin = new DateTime(2000 + int.Parse(m.Groups[2].Value), int.Parse(m.Groups[1].Value), 1);
        if (fin <= maintenant) return "Cette carte est expirée.";
        if (!Regex.IsMatch((c.Cvv ?? "").Trim(), @"^\d{3,4}$")) return "CVV invalide (3 ou 4 chiffres).";
        return null;
    }
}

/// <summary>Cas d'utilisation : création de compte et authentification.</summary>
public class AuthService
{
    private readonly IAsyncRepository<Client> _clients;
    private readonly IAsyncRepository<Panier> _paniers;
    private readonly IPasswordHasher _hasher;
    private readonly ITokenGenerator _tokens;

    public AuthService(IAsyncRepository<Client> clients, IAsyncRepository<Panier> paniers, IPasswordHasher hasher, ITokenGenerator tokens)
    {
        _clients = clients; _paniers = paniers; _hasher = hasher; _tokens = tokens;
    }

    public async Task<Resultat<AuthReponse>> InscrireAsync(InscriptionDto dto, CancellationToken ct = default)
    {
        var erreurs = new Dictionary<string, string[]>();
        Validation.Exiger(erreurs, !string.IsNullOrWhiteSpace(dto.Nom), "nom", "Le nom est obligatoire.");
        Validation.Exiger(erreurs, Validation.CourrielValide(dto.Courriel), "courriel", "Le courriel est invalide.");
        Validation.Exiger(erreurs, !string.IsNullOrWhiteSpace(dto.MotDePasse) && dto.MotDePasse.Length >= 6, "motDePasse", "Le mot de passe doit contenir au moins 6 caractères.");
        Validation.Exiger(erreurs, !string.IsNullOrWhiteSpace(dto.Telephone), "telephone", "Le téléphone est obligatoire.");
        Validation.ValiderAdresse(erreurs, dto.Adresse);
        if (erreurs.Count > 0) return Resultat<AuthReponse>.Echec(TypeErreur.Validation, "Certains champs sont invalides.", erreurs);

        var existant = await _clients.FirstOrDefaultAsync(new ClientParCourrielSpec(dto.Courriel), ct);
        if (existant is not null)
            return Resultat<AuthReponse>.Echec(TypeErreur.Conflit, "Cette adresse courriel est déjà associée à un compte.");

        var adresse = new Adresse(dto.Adresse.Libelle ?? "Domicile", dto.Adresse.Rue, dto.Adresse.Ville, dto.Adresse.CodePostal, dto.Adresse.Pays);
        var client = new Client(dto.Nom, dto.Courriel, _hasher.Hacher(dto.MotDePasse), dto.Telephone, adresse);
        await _clients.AddAsync(client, ct);
        await _paniers.AddAsync(new Panier(client.Id), ct);
        return Resultat.Ok(new AuthReponse(_tokens.Generer(client), client.ToDto()));
    }

    public async Task<Resultat<AuthReponse>> ConnecterAsync(ConnexionDto dto, CancellationToken ct = default)
    {
        var client = string.IsNullOrWhiteSpace(dto.Courriel) ? null : await _clients.FirstOrDefaultAsync(new ClientParCourrielSpec(dto.Courriel), ct);
        if (client is null || !_hasher.Verifier(dto.MotDePasse ?? "", client.MotDePasseHash))
            return Resultat<AuthReponse>.Echec(TypeErreur.NonAutorise, "Courriel ou mot de passe incorrect.");
        return Resultat.Ok(new AuthReponse(_tokens.Generer(client), client.ToDto()));
    }
}

/// <summary>Cas d'utilisation : profil et carnet d'adresses.</summary>
public class ProfilService
{
    private readonly IAsyncRepository<Client> _clients;
    private readonly IPasswordHasher _hasher;

    public ProfilService(IAsyncRepository<Client> clients, IPasswordHasher hasher) { _clients = clients; _hasher = hasher; }

    private Task<Client?> Charger(int clientId, CancellationToken ct) => _clients.FirstOrDefaultAsync(new ClientAvecAdressesSpec(clientId), ct);

    public async Task<Resultat<ClientDto>> ConsulterAsync(int clientId, CancellationToken ct = default)
    {
        var c = await Charger(clientId, ct);
        return c is null ? Resultat<ClientDto>.Echec(TypeErreur.NonTrouve, "Compte introuvable.") : Resultat.Ok(c.ToDto());
    }

    public async Task<Resultat<ClientDto>> ModifierAsync(int clientId, ModificationProfilDto dto, CancellationToken ct = default)
    {
        var c = await Charger(clientId, ct);
        if (c is null) return Resultat<ClientDto>.Echec(TypeErreur.NonTrouve, "Compte introuvable.");
        var erreurs = new Dictionary<string, string[]>();
        Validation.Exiger(erreurs, !string.IsNullOrWhiteSpace(dto.Nom), "nom", "Le nom est obligatoire.");
        Validation.Exiger(erreurs, Validation.CourrielValide(dto.Courriel), "courriel", "Le courriel est invalide.");
        Validation.Exiger(erreurs, !string.IsNullOrWhiteSpace(dto.Telephone), "telephone", "Le téléphone est obligatoire.");
        Validation.Exiger(erreurs, string.IsNullOrWhiteSpace(dto.MotDePasse) || dto.MotDePasse.Length >= 6, "motDePasse", "Le mot de passe doit contenir au moins 6 caractères.");
        if (erreurs.Count > 0) return Resultat<ClientDto>.Echec(TypeErreur.Validation, "Certains champs sont invalides.", erreurs);

        var autre = await _clients.FirstOrDefaultAsync(new ClientParCourrielSpec(dto.Courriel), ct);
        if (autre is not null && autre.Id != clientId)
            return Resultat<ClientDto>.Echec(TypeErreur.Conflit, "Cette adresse courriel est déjà associée à un autre compte.");

        c.ModifierProfil(dto.Nom, dto.Courriel, dto.Telephone, string.IsNullOrWhiteSpace(dto.MotDePasse) ? null : _hasher.Hacher(dto.MotDePasse));
        await _clients.UpdateAsync(c, ct);
        return Resultat.Ok(c.ToDto());
    }

    public async Task<Resultat<IReadOnlyList<AdresseDto>>> ListerAdressesAsync(int clientId, CancellationToken ct = default)
    {
        var c = await Charger(clientId, ct);
        return c is null ? Resultat<IReadOnlyList<AdresseDto>>.Echec(TypeErreur.NonTrouve, "Compte introuvable.") : Resultat.Ok(c.ToDto().Adresses);
    }

    public async Task<Resultat<AdresseDto>> AjouterAdresseAsync(int clientId, AdresseModification dto, CancellationToken ct = default)
    {
        var c = await Charger(clientId, ct);
        if (c is null) return Resultat<AdresseDto>.Echec(TypeErreur.NonTrouve, "Compte introuvable.");
        var erreurs = new Dictionary<string, string[]>();
        Validation.ValiderAdresse(erreurs, new AdresseSaisie(dto.Libelle, dto.Rue, dto.Ville, dto.CodePostal, dto.Pays), "");
        if (erreurs.Count > 0) return Resultat<AdresseDto>.Echec(TypeErreur.Validation, "Adresse invalide.", erreurs);
        var a = c.AjouterAdresse(new Adresse(dto.Libelle, dto.Rue, dto.Ville, dto.CodePostal, dto.Pays), dto.EstPrincipale);
        await _clients.UpdateAsync(c, ct);
        return Resultat.Ok(a.ToDto());
    }

    public async Task<Resultat<AdresseDto>> ModifierAdresseAsync(int clientId, int adresseId, AdresseModification dto, CancellationToken ct = default)
    {
        var c = await Charger(clientId, ct);
        if (c is null) return Resultat<AdresseDto>.Echec(TypeErreur.NonTrouve, "Compte introuvable.");
        var erreurs = new Dictionary<string, string[]>();
        Validation.ValiderAdresse(erreurs, new AdresseSaisie(dto.Libelle, dto.Rue, dto.Ville, dto.CodePostal, dto.Pays), "");
        if (erreurs.Count > 0) return Resultat<AdresseDto>.Echec(TypeErreur.Validation, "Adresse invalide.", erreurs);
        if (!c.ModifierAdresse(adresseId, dto.Libelle, dto.Rue, dto.Ville, dto.CodePostal, dto.Pays, dto.EstPrincipale))
            return Resultat<AdresseDto>.Echec(TypeErreur.NonTrouve, "Adresse introuvable.");
        await _clients.UpdateAsync(c, ct);
        return Resultat.Ok(c.ObtenirAdresse(adresseId)!.ToDto());
    }

    public async Task<Resultat<bool>> SupprimerAdresseAsync(int clientId, int adresseId, CancellationToken ct = default)
    {
        var c = await Charger(clientId, ct);
        if (c is null) return Resultat<bool>.Echec(TypeErreur.NonTrouve, "Compte introuvable.");
        try
        {
            if (!c.SupprimerAdresse(adresseId)) return Resultat<bool>.Echec(TypeErreur.NonTrouve, "Adresse introuvable.");
        }
        catch (DomainException e) { return Resultat<bool>.Echec(TypeErreur.Conflit, e.Message); }
        await _clients.UpdateAsync(c, ct);
        return Resultat.Ok(true);
    }
}

/// <summary>Cas d'utilisation : consultation du catalogue.</summary>
public class CatalogueService
{
    private readonly IAsyncRepository<Produit> _produits;
    private readonly IAsyncRepository<Categorie> _categories;

    public CatalogueService(IAsyncRepository<Produit> produits, IAsyncRepository<Categorie> categories) { _produits = produits; _categories = categories; }

    public async Task<IReadOnlyList<CategorieDto>> ListerCategoriesAsync(CancellationToken ct = default)
    {
        var cats = await _categories.ListAsync(new CategoriesAvecSousCategoriesSpec(), ct);
        return cats.Select(c => new CategorieDto(c.Nom, c.Icone, c.SousCategories.Select(s => s.Nom).ToList())).ToList();
    }

    public async Task<PagedProduits> RechercherAsync(string? q, string? categorie, string? sousCategorie, string? tri, int page, int taille, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        taille = Math.Clamp(taille, 1, 100);
        var total = await _produits.CountAsync(new ProduitsFiltresSpec(q, categorie, sousCategorie, paginer: false), ct);
        var items = await _produits.ListAsync(new ProduitsFiltresSpec(q, categorie, sousCategorie, tri, page, taille), ct);
        return new PagedProduits(items.Select(p => p.ToDto()).ToList(), total, page, taille);
    }

    public async Task<Resultat<ProduitDto>> ObtenirAsync(int id, CancellationToken ct = default)
    {
        var p = await _produits.FirstOrDefaultAsync(new ProduitParIdSpec(id), ct);
        return p is null ? Resultat<ProduitDto>.Echec(TypeErreur.NonTrouve, "Produit introuvable.") : Resultat.Ok(p.ToDto());
    }
}

/// <summary>Cas d'utilisation : panier actif du compte.</summary>
public class PanierService
{
    private readonly IAsyncRepository<Panier> _paniers;
    private readonly IAsyncRepository<Produit> _produits;

    public PanierService(IAsyncRepository<Panier> paniers, IAsyncRepository<Produit> produits) { _paniers = paniers; _produits = produits; }

    public async Task<Panier> ObtenirOuCreerAsync(int clientId, CancellationToken ct)
    {
        var p = await _paniers.FirstOrDefaultAsync(new PanierDuClientSpec(clientId), ct);
        if (p is not null) return p;
        await _paniers.AddAsync(new Panier(clientId), ct);
        return (await _paniers.FirstOrDefaultAsync(new PanierDuClientSpec(clientId), ct))!;
    }

    public async Task<PanierDto> ConsulterAsync(int clientId, CancellationToken ct = default) =>
        (await ObtenirOuCreerAsync(clientId, ct)).ToDto();

    public async Task<Resultat<PanierDto>> AjouterAsync(int clientId, LignePanierSaisie dto, CancellationToken ct = default)
    {
        var produit = await _produits.GetByIdAsync(dto.ProduitId, ct);
        if (produit is null) return Resultat<PanierDto>.Echec(TypeErreur.NonTrouve, "Produit introuvable.");
        if (dto.Quantite <= 0) return Resultat<PanierDto>.Echec(TypeErreur.Validation, "La quantité doit être supérieure à zéro.");
        if (produit.Stock <= 0) return Resultat<PanierDto>.Echec(TypeErreur.Conflit, $"« {produit.Nom} » est épuisé.");
        var panier = await ObtenirOuCreerAsync(clientId, ct);
        var deja = panier.ObtenirLigne(produit.Id)?.Quantite ?? 0;
        var aAjouter = Math.Min(dto.Quantite, produit.Stock - deja);
        if (aAjouter <= 0) return Resultat<PanierDto>.Echec(TypeErreur.Conflit, $"La quantité maximale disponible de « {produit.Nom} » est déjà dans votre panier.");
        panier.Ajouter(produit.Id, aAjouter);
        await _paniers.UpdateAsync(panier, ct);
        return Resultat.Ok((await ObtenirOuCreerAsync(clientId, ct)).ToDto());
    }

    public async Task<Resultat<PanierDto>> ModifierQuantiteAsync(int clientId, int produitId, int quantite, CancellationToken ct = default)
    {
        var panier = await ObtenirOuCreerAsync(clientId, ct);
        var ligne = panier.ObtenirLigne(produitId);
        if (ligne is null) return Resultat<PanierDto>.Echec(TypeErreur.NonTrouve, "Ce produit n'est pas dans le panier.");
        quantite = Math.Min(quantite, ligne.Produit.Stock);
        panier.ModifierQuantite(produitId, quantite);
        await _paniers.UpdateAsync(panier, ct);
        return Resultat.Ok((await ObtenirOuCreerAsync(clientId, ct)).ToDto());
    }

    public async Task<Resultat<PanierDto>> RetirerAsync(int clientId, int produitId, CancellationToken ct = default)
    {
        var panier = await ObtenirOuCreerAsync(clientId, ct);
        if (!panier.Retirer(produitId)) return Resultat<PanierDto>.Echec(TypeErreur.NonTrouve, "Ce produit n'est pas dans le panier.");
        await _paniers.UpdateAsync(panier, ct);
        return Resultat.Ok(panier.ToDto());
    }

    public async Task<PanierDto> ViderAsync(int clientId, CancellationToken ct = default)
    {
        var panier = await ObtenirOuCreerAsync(clientId, ct);
        panier.Vider();
        await _paniers.UpdateAsync(panier, ct);
        return panier.ToDto();
    }

    /// <summary>Fusionne le panier invité (côté client) dans le panier du compte; quantités plafonnées au stock.</summary>
    public async Task<PanierDto> FusionnerAsync(int clientId, FusionPanierDto dto, CancellationToken ct = default)
    {
        var panier = await ObtenirOuCreerAsync(clientId, ct);
        foreach (var l in dto.Lignes.Where(l => l.Quantite > 0))
        {
            var produit = await _produits.GetByIdAsync(l.ProduitId, ct);
            if (produit is null || produit.Stock <= 0) continue;
            var deja = panier.ObtenirLigne(produit.Id)?.Quantite ?? 0;
            var aAjouter = Math.Min(l.Quantite, produit.Stock - deja);
            if (aAjouter > 0) panier.Ajouter(produit.Id, aAjouter);
        }
        await _paniers.UpdateAsync(panier, ct);
        return (await ObtenirOuCreerAsync(clientId, ct)).ToDto();
    }
}

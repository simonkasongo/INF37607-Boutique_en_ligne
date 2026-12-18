using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Xml.Linq;
using Core.Entities;
using Core.Interfaces;
using Microsoft.IdentityModel.Tokens;

namespace Infrastructure.Services;

public class JwtOptions
{
    public string Secret { get; set; } = "Kipepeo_INF37607_CleSecrete_Developpement_2026_SuperLongue!";
    public string Issuer { get; set; } = "Kipepeo.Api";
    public string Audience { get; set; } = "Kipepeo.Client";
    public int ExpirationHeures { get; set; } = 24;
}

public class DossiersOptions
{
    public string DossierXml { get; set; } = "Sorties/Xml";
    public string DossierCourriels { get; set; } = "Sorties/Courriels";
}

/// <summary>Hachage PBKDF2-SHA256 salé (sans dépendance externe).</summary>
public class Pbkdf2PasswordHasher : IPasswordHasher
{
    private const int Iterations = 100_000;
    private const int SaltSize = 16;
    private const int KeySize = 32;

    public string Hacher(string motDePasse)
    {
        var salt = RandomNumberGenerator.GetBytes(SaltSize);
        var key = Rfc2898DeriveBytes.Pbkdf2(motDePasse, salt, Iterations, HashAlgorithmName.SHA256, KeySize);
        return $"{Iterations}.{Convert.ToBase64String(salt)}.{Convert.ToBase64String(key)}";
    }

    public bool Verifier(string motDePasse, string hash)
    {
        var parts = hash.Split('.');
        if (parts.Length != 3 || !int.TryParse(parts[0], out var iter)) return false;
        var salt = Convert.FromBase64String(parts[1]);
        var expected = Convert.FromBase64String(parts[2]);
        var actual = Rfc2898DeriveBytes.Pbkdf2(motDePasse, salt, iter, HashAlgorithmName.SHA256, expected.Length);
        return CryptographicOperations.FixedTimeEquals(actual, expected);
    }
}

/// <summary>Génération des jetons JWT pour l'authentification Bearer.</summary>
public class JwtTokenGenerator : ITokenGenerator
{
    private readonly JwtOptions _options;

    public JwtTokenGenerator(JwtOptions options) => _options = options;

    public string Generer(Client client)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_options.Secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, client.Id.ToString()),
            new Claim(ClaimTypes.NameIdentifier, client.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, client.Courriel),
            new Claim(ClaimTypes.Name, client.Nom)
        };
        var token = new JwtSecurityToken(
            issuer: _options.Issuer,
            audience: _options.Audience,
            claims: claims,
            expires: DateTime.UtcNow.AddHours(_options.ExpirationHeures),
            signingCredentials: creds);
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}

/// <summary>Service de paiement simulé : accepte toute carte Luhn valide, refuse celles terminant par 0002.</summary>
public class SimulatedPaymentService : IPaymentService
{
    public Task<ResultatPaiement> AutoriserAsync(DemandePaiement demande, CancellationToken ct = default)
    {
        var chiffres = Regex.Replace(demande.NumeroCarte ?? "", @"[\s-]+", "");
        var derniers = chiffres.Length >= 4 ? chiffres[^4..] : chiffres;
        var reference = $"PAY-{DateTime.UtcNow:yyyyMMddHHmmss}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}";

        if (chiffres.EndsWith("0002", StringComparison.Ordinal))
            return Task.FromResult(new ResultatPaiement(false, reference, derniers, "Fonds insuffisants / carte refusée"));

        return Task.FromResult(new ResultatPaiement(true, reference, derniers, null));
    }

    public Task<ResultatRemboursement> DemanderRemboursementAsync(string referencePaiement, decimal montant, string numeroCommande, CancellationToken ct = default)
    {
        var refRemb = $"REF-{DateTime.UtcNow:yyyyMMddHHmmss}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}";
        return Task.FromResult(new ResultatRemboursement(true, refRemb));
    }
}

/// <summary>Enregistre chaque courriel simulé (JSON + TXT lisible) dans un dossier configurable.</summary>
public class FileEmailService : IEmailService
{
    private readonly string _dossier;
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        WriteIndented = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

    public FileEmailService(DossiersOptions options, string basePath)
    {
        _dossier = Path.IsPathRooted(options.DossierCourriels)
            ? options.DossierCourriels
            : Path.Combine(basePath, options.DossierCourriels);
    }

    public async Task EnvoyerAsync(CourrielMessage message, CancellationToken ct = default)
    {
        Directory.CreateDirectory(_dossier);
        var maintenant = DateTime.UtcNow;
        var nomBase = $"{maintenant:yyyyMMdd_HHmmss_fff}_{Guid.NewGuid().ToString("N")[..6]}";
        var fichierJson = $"{nomBase}.json";
        var item = new CourrielSimule(fichierJson, message.Destinataire, message.Sujet, maintenant, message.Corps);

        await File.WriteAllTextAsync(Path.Combine(_dossier, fichierJson), JsonSerializer.Serialize(item, JsonOpts), Encoding.UTF8, ct);
        var txt = $"À : {message.Destinataire}\nDate : {maintenant:O}\nSujet : {message.Sujet}\n----------------------------------------\n{message.Corps}\n";
        await File.WriteAllTextAsync(Path.Combine(_dossier, $"{nomBase}.txt"), txt, Encoding.UTF8, ct);
    }

    public async Task<IReadOnlyList<CourrielSimule>> ListerAsync(CancellationToken ct = default)
    {
        if (!Directory.Exists(_dossier)) return Array.Empty<CourrielSimule>();
        var list = new List<CourrielSimule>();
        foreach (var file in Directory.GetFiles(_dossier, "*.json").OrderByDescending(f => f))
        {
            try
            {
                var json = await File.ReadAllTextAsync(file, Encoding.UTF8, ct);
                var item = JsonSerializer.Deserialize<CourrielSimule>(json, JsonOpts);
                if (item is not null) list.Add(item);
            }
            catch { /* ignorer un fichier corrompu */ }
        }
        return list;
    }
}

/// <summary>Dépose un fichier XML de demande de préparation pour l'entrepôt dans un dossier configurable.</summary>
public class FileXmlPublicationService : IPublicationXmlService
{
    private readonly string _dossier;

    public FileXmlPublicationService(DossiersOptions options, string basePath)
    {
        _dossier = Path.IsPathRooted(options.DossierXml)
            ? options.DossierXml
            : Path.Combine(basePath, options.DossierXml);
    }

    public async Task<string> PublierDemandePreparationAsync(DemandePreparation demande, CancellationToken ct = default)
    {
        Directory.CreateDirectory(_dossier);
        var doc = new XDocument(
            new XDeclaration("1.0", "utf-8", "yes"),
            new XElement("DemandePreparation",
                new XElement("NumeroCommande", demande.NumeroCommande),
                new XElement("DateCommande", demande.DateCommande.ToString("O")),
                new XElement("ModeLivraison", demande.ModeLivraison),
                new XElement("Produits",
                    demande.Lignes.Select(l =>
                        new XElement("Produit",
                            new XElement("ProduitId", l.ProduitId),
                            new XElement("Nom", l.Nom),
                            new XElement("Quantite", l.Quantite))))));

        var chemin = Path.Combine(_dossier, $"Preparation_{demande.NumeroCommande}.xml");
        await File.WriteAllTextAsync(chemin, doc.ToString(), Encoding.UTF8, ct);
        return chemin;
    }
}

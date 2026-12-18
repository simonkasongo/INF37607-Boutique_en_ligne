using Core.Entities;

namespace Core.Interfaces;

public record DemandePaiement(string Titulaire, string NumeroCarte, string Expiration, string Cvv, string Type, decimal Montant, string Description);

public record ResultatPaiement(bool Autorise, string Reference, string DerniersChiffres, string? Motif);

public record ResultatRemboursement(bool Accepte, string Reference);

/// <summary>Contrat vers le service de paiement (réel ou simulé).</summary>
public interface IPaymentService
{
    Task<ResultatPaiement> AutoriserAsync(DemandePaiement demande, CancellationToken ct = default);
    Task<ResultatRemboursement> DemanderRemboursementAsync(string referencePaiement, decimal montant, string numeroCommande, CancellationToken ct = default);
}

public record CourrielMessage(string Destinataire, string Sujet, string Corps);

public record CourrielSimule(string Fichier, string Destinataire, string Sujet, DateTime Date, string Corps);

/// <summary>Envoi de courriels (implémenté par un dossier de courriels simulés).</summary>
public interface IEmailService
{
    Task EnvoyerAsync(CourrielMessage message, CancellationToken ct = default);
    Task<IReadOnlyList<CourrielSimule>> ListerAsync(CancellationToken ct = default);
}

public record LignePreparation(int ProduitId, string Nom, int Quantite);

public record DemandePreparation(string NumeroCommande, DateTime DateCommande, string ModeLivraison, IReadOnlyList<LignePreparation> Lignes);

/// <summary>Publication du fichier XML de préparation destiné à l'entrepôt.</summary>
public interface IPublicationXmlService
{
    /// <returns>Chemin complet du fichier déposé.</returns>
    Task<string> PublierDemandePreparationAsync(DemandePreparation demande, CancellationToken ct = default);
}

public interface IPasswordHasher
{
    string Hacher(string motDePasse);
    bool Verifier(string motDePasse, string hash);
}

public interface ITokenGenerator
{
    string Generer(Client client);
}

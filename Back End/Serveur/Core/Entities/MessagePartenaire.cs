using SharedKernel;
using SharedKernel.Interfaces;

namespace Core.Entities;

/// <summary>Journal des messages échangés avec les partenaires (entrepôt, transporteur, service de paiement).</summary>
public class MessagePartenaire : BaseEntity, IAggregateRoot
{
    private MessagePartenaire() { }

    public MessagePartenaire(string numeroCommande, Partenaire partenaire, DirectionMessage direction, string type, string contenu, DateTime date)
    {
        NumeroCommande = numeroCommande;
        Partenaire = partenaire;
        Direction = direction;
        Type = type;
        Contenu = contenu;
        DateMessage = date;
    }

    public string NumeroCommande { get; private set; } = string.Empty;
    public Partenaire Partenaire { get; private set; }
    public DirectionMessage Direction { get; private set; }
    public string Type { get; private set; } = string.Empty;
    public string Contenu { get; private set; } = string.Empty;
    public DateTime DateMessage { get; private set; }
}

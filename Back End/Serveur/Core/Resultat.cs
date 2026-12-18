namespace Core;

public enum TypeErreur { Validation, NonTrouve, Conflit, NonAutorise, PaiementRefuse }

public record ErreurMetier(TypeErreur Type, string Message,
    IDictionary<string, string[]>? Erreurs = null, object? Donnees = null);

/// <summary>Résultat d'un cas d'utilisation : succès avec valeur, ou erreur métier traduite en HTTP par les contrôleurs.</summary>
public class Resultat<T>
{
    private Resultat() { }

    public bool Succes { get; private init; }
    public T? Valeur { get; private init; }
    public ErreurMetier? Erreur { get; private init; }

    public static Resultat<T> Ok(T valeur) => new() { Succes = true, Valeur = valeur };

    public static Resultat<T> Echec(TypeErreur type, string message, IDictionary<string, string[]>? erreurs = null, object? donnees = null) =>
        new() { Erreur = new ErreurMetier(type, message, erreurs, donnees) };

    public static Resultat<T> Echec(ErreurMetier erreur) => new() { Erreur = erreur };
}

public static class Resultat
{
    public static Resultat<T> Ok<T>(T valeur) => Resultat<T>.Ok(valeur);
}

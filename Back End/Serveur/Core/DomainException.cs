namespace Core;

/// <summary>Violation d'une règle métier du domaine (transition d'état interdite, invariant brisé...).</summary>
public class DomainException : Exception
{
    public DomainException(string message) : base(message) { }
}

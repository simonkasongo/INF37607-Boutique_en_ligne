namespace SharedKernel;

/// <summary>Entité de base : identifiée par un Id entier (clé primaire).</summary>
public abstract class BaseEntity
{
    public int Id { get; protected set; }
}

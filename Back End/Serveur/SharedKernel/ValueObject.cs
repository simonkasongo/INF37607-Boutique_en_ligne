using System.Reflection;

namespace SharedKernel;

/// <summary>Objet-valeur : égalité structurelle sur ses propriétés et champs publics.</summary>
public abstract class ValueObject : IEquatable<ValueObject>
{
    private List<PropertyInfo>? _properties;
    private List<FieldInfo>? _fields;

    public bool Equals(ValueObject? obj) => Equals(obj as object);

    public override bool Equals(object? obj)
    {
        if (obj is null || GetType() != obj.GetType()) return false;
        foreach (var p in GetProperties())
            if (!Equals(p.GetValue(this, null), p.GetValue(obj, null))) return false;
        foreach (var f in GetFields())
            if (!Equals(f.GetValue(this), f.GetValue(obj))) return false;
        return true;
    }

    public override int GetHashCode()
    {
        var hash = new HashCode();
        foreach (var p in GetProperties()) hash.Add(p.GetValue(this, null));
        foreach (var f in GetFields()) hash.Add(f.GetValue(this));
        return hash.ToHashCode();
    }

    public static bool operator ==(ValueObject? a, ValueObject? b) => a is null ? b is null : a.Equals(b);
    public static bool operator !=(ValueObject? a, ValueObject? b) => !(a == b);

    private List<PropertyInfo> GetProperties() =>
        _properties ??= GetType().GetProperties(BindingFlags.Instance | BindingFlags.Public)
            .Where(p => p.GetIndexParameters().Length == 0).ToList();

    private List<FieldInfo> GetFields() =>
        _fields ??= GetType().GetFields(BindingFlags.Instance | BindingFlags.Public).ToList();
}

using Microsoft.EntityFrameworkCore;
using SharedKernel;
using SharedKernel.Interfaces;

namespace Infrastructure.Data;

public static class SpecificationEvaluator<T> where T : BaseEntity
{
    public static IQueryable<T> GetQuery(IQueryable<T> inputQuery, ISpecification<T> spec)
    {
        var query = inputQuery;

        if (spec.Criteria is not null)
            query = query.Where(spec.Criteria);

        query = spec.Includes.Aggregate(query, (current, include) => current.Include(include));
        query = spec.IncludeStrings.Aggregate(query, (current, include) => current.Include(include));

        if (spec.OrderBy is not null)
            query = query.OrderBy(spec.OrderBy);
        else if (spec.OrderByDescending is not null)
            query = query.OrderByDescending(spec.OrderByDescending);

        if (spec.GroupBy is not null)
            query = query.GroupBy(spec.GroupBy).SelectMany(x => x);

        if (spec.IsPagingEnabled)
            query = query.Skip(spec.Skip).Take(spec.Take);

        return query;
    }
}

/// <summary>Implémentation EF Core générique des dépôts définis dans SharedKernel.</summary>
public class EfRepository<T> : IAsyncRepository<T>, IRepository<T> where T : BaseEntity, IAggregateRoot
{
    protected readonly KipepeoDbContext _db;

    public EfRepository(KipepeoDbContext db) => _db = db;

    // --- Asynchrone ---
    public async Task<T?> GetByIdAsync(int id, CancellationToken ct = default) =>
        await _db.Set<T>().FindAsync(new object[] { id }, ct);

    public async Task<IReadOnlyList<T>> ListAllAsync(CancellationToken ct = default) =>
        await _db.Set<T>().ToListAsync(ct);

    public async Task<IReadOnlyList<T>> ListAsync(ISpecification<T> spec, CancellationToken ct = default) =>
        await ApplySpecification(spec).ToListAsync(ct);

    public async Task<T?> FirstOrDefaultAsync(ISpecification<T> spec, CancellationToken ct = default) =>
        await ApplySpecification(spec).FirstOrDefaultAsync(ct);

    public async Task<T> AddAsync(T entity, CancellationToken ct = default)
    {
        await _db.Set<T>().AddAsync(entity, ct);
        await _db.SaveChangesAsync(ct);
        return entity;
    }

    public async Task UpdateAsync(T entity, CancellationToken ct = default)
    {
        _db.Set<T>().Update(entity);
        await _db.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(T entity, CancellationToken ct = default)
    {
        _db.Set<T>().Remove(entity);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<int> CountAsync(ISpecification<T> spec, CancellationToken ct = default) =>
        await ApplySpecification(spec).CountAsync(ct);

    // --- Synchrone ---
    public T? GetById(int id) => _db.Set<T>().Find(id);
    public IReadOnlyList<T> ListAll() => _db.Set<T>().ToList();
    public IReadOnlyList<T> List(ISpecification<T> spec) => ApplySpecification(spec).ToList();
    public T Add(T entity) { _db.Set<T>().Add(entity); _db.SaveChanges(); return entity; }
    public int Update(T entity) { _db.Set<T>().Update(entity); return _db.SaveChanges(); }
    public int Delete(T entity) { _db.Set<T>().Remove(entity); return _db.SaveChanges(); }
    public int Count(ISpecification<T> spec) => ApplySpecification(spec).Count();

    private IQueryable<T> ApplySpecification(ISpecification<T> spec) =>
        SpecificationEvaluator<T>.GetQuery(_db.Set<T>().AsQueryable(), spec);
}

using System.Text.Json;
using Core.Entities;
using Core.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Data;

/// <summary>Initialise la base SQL Server avec le catalogue Kipepeo et un compte client de démonstration.</summary>
public static class SeedData
{
    private record SeedCategorie(string Nom, string Icone, List<string> SousCategories);
    private record SeedProduit(string Ref, string Categorie, string SousCategorie, string? Marque, string Nom, string Description, decimal Prix, string ImageUrl, int Stock, decimal Note);

    private static readonly JsonSerializerOptions JsonOpts = new() { PropertyNameCaseInsensitive = true };

    public static async Task InitialiserAsync(KipepeoDbContext db, IPasswordHasher hasher, string seedDir, CancellationToken ct = default)
    {
        // 1. Catégories et sous-catégories
        if (!await db.Categories.AnyAsync(ct))
        {
            var catPath = Path.Combine(seedDir, "categories.json");
            if (File.Exists(catPath))
            {
                var cats = JsonSerializer.Deserialize<List<SeedCategorie>>(await File.ReadAllTextAsync(catPath, ct), JsonOpts) ?? new();
                foreach (var c in cats)
                    db.Categories.Add(new Categorie(c.Nom, c.Icone, c.SousCategories));
                await db.SaveChangesAsync(ct);
            }
        }

        // 2. Produits
        if (!await db.Produits.AnyAsync(ct))
        {
            var prodPath = Path.Combine(seedDir, "produits.json");
            if (File.Exists(prodPath))
            {
                var catsDb = await db.Categories.Include(c => c.SousCategories).ToListAsync(ct);
                var prods = JsonSerializer.Deserialize<List<SeedProduit>>(await File.ReadAllTextAsync(prodPath, ct), JsonOpts) ?? new();
                foreach (var p in prods)
                {
                    var cat = catsDb.FirstOrDefault(c => c.Nom == p.Categorie);
                    var sub = cat?.SousCategories.FirstOrDefault(s => s.Nom == p.SousCategorie);
                    if (cat is null || sub is null) continue;
                    db.Produits.Add(new Produit(p.Ref, p.Nom, p.Description, p.Prix, p.ImageUrl, p.Marque, p.Note, p.Stock, cat.Id, sub.Id));
                }
                await db.SaveChangesAsync(ct);
            }
        }

        // 3. Compte de démonstration (kass0007@uqar.ca / demo1234)
        if (!await db.Clients.AnyAsync(ct))
        {
            var domicile = new Adresse("Domicile", "1595, boulevard Alphonse-Desjardins", "Lévis", "G6V 0A6", "Canada");
            var client = new Client("Simon Kasongo", "kass0007@uqar.ca", hasher.Hacher("demo1234"), "418-555-1111", domicile);
            client.AjouterAdresse(new Adresse("Bureau", "900, rue Saint-Jean, bureau 200", "Québec", "G1R 1R3", "Canada"), false);
            db.Clients.Add(client);
            await db.SaveChangesAsync(ct);

            db.Paniers.Add(new Panier(client.Id));
            await db.SaveChangesAsync(ct);
        }
    }
}

using Core.Entities;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Data;

public class KipepeoDbContext : DbContext
{
    public KipepeoDbContext(DbContextOptions<KipepeoDbContext> options) : base(options) { }

    public DbSet<Client> Clients => Set<Client>();
    public DbSet<Adresse> Adresses => Set<Adresse>();
    public DbSet<Categorie> Categories => Set<Categorie>();
    public DbSet<SousCategorie> SousCategories => Set<SousCategorie>();
    public DbSet<Produit> Produits => Set<Produit>();
    public DbSet<Panier> Paniers => Set<Panier>();
    public DbSet<LignePanier> LignesPanier => Set<LignePanier>();
    public DbSet<Commande> Commandes => Set<Commande>();
    public DbSet<LigneCommande> LignesCommande => Set<LigneCommande>();
    public DbSet<MessagePartenaire> MessagesPartenaires => Set<MessagePartenaire>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Client & Adresses
        modelBuilder.Entity<Client>(b =>
        {
            b.ToTable("Clients");
            b.HasKey(c => c.Id);
            b.Property(c => c.Nom).IsRequired().HasMaxLength(150);
            b.Property(c => c.Courriel).IsRequired().HasMaxLength(200);
            b.HasIndex(c => c.Courriel).IsUnique();
            b.Property(c => c.MotDePasseHash).IsRequired().HasMaxLength(300);
            b.Property(c => c.Telephone).IsRequired().HasMaxLength(40);
            b.HasMany(c => c.Adresses)
             .WithOne()
             .HasForeignKey(a => a.ClientId)
             .OnDelete(DeleteBehavior.Cascade);
            b.Navigation(c => c.Adresses).UsePropertyAccessMode(PropertyAccessMode.Field);
        });

        modelBuilder.Entity<Adresse>(b =>
        {
            b.ToTable("Adresses");
            b.HasKey(a => a.Id);
            b.Property(a => a.Libelle).IsRequired().HasMaxLength(80);
            b.Property(a => a.Rue).IsRequired().HasMaxLength(200);
            b.Property(a => a.Ville).IsRequired().HasMaxLength(100);
            b.Property(a => a.CodePostal).IsRequired().HasMaxLength(20);
            b.Property(a => a.Pays).IsRequired().HasMaxLength(80);
        });

        // Catégories & Sous-catégories
        modelBuilder.Entity<Categorie>(b =>
        {
            b.ToTable("Categories");
            b.HasKey(c => c.Id);
            b.Property(c => c.Nom).IsRequired().HasMaxLength(120);
            b.HasIndex(c => c.Nom).IsUnique();
            b.Property(c => c.Icone).IsRequired().HasMaxLength(16);
            b.HasMany(c => c.SousCategories)
             .WithOne()
             .HasForeignKey(s => s.CategorieId)
             .OnDelete(DeleteBehavior.Cascade);
            b.Navigation(c => c.SousCategories).UsePropertyAccessMode(PropertyAccessMode.Field);
        });

        modelBuilder.Entity<SousCategorie>(b =>
        {
            b.ToTable("SousCategories");
            b.HasKey(s => s.Id);
            b.Property(s => s.Nom).IsRequired().HasMaxLength(120);
            b.HasIndex(s => new { s.CategorieId, s.Nom }).IsUnique();
        });

        // Produits
        modelBuilder.Entity<Produit>(b =>
        {
            b.ToTable("Produits");
            b.HasKey(p => p.Id);
            b.Property(p => p.Reference).IsRequired().HasMaxLength(50);
            b.HasIndex(p => p.Reference).IsUnique();
            b.Property(p => p.Nom).IsRequired().HasMaxLength(250);
            b.Property(p => p.Description).IsRequired().HasMaxLength(2000);
            b.Property(p => p.Prix).HasPrecision(10, 2);
            b.Property(p => p.ImageUrl).IsRequired().HasMaxLength(500);
            b.Property(p => p.Marque).HasMaxLength(120);
            b.Property(p => p.Note).HasPrecision(3, 1);
            b.Property(p => p.RowVersion).IsRowVersion();
            b.HasOne(p => p.Categorie).WithMany().HasForeignKey(p => p.CategorieId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne(p => p.SousCategorie).WithMany().HasForeignKey(p => p.SousCategorieId).OnDelete(DeleteBehavior.Restrict);
        });

        // Panier & LignesPanier (un seul panier actif par client)
        modelBuilder.Entity<Panier>(b =>
        {
            b.ToTable("Paniers");
            b.HasKey(p => p.Id);
            b.HasIndex(p => p.ClientId).IsUnique();
            b.Property(p => p.RowVersion).IsRowVersion();
            b.HasOne<Client>().WithOne().HasForeignKey<Panier>(p => p.ClientId).OnDelete(DeleteBehavior.Cascade);
            b.HasMany(p => p.Lignes)
             .WithOne()
             .HasForeignKey(l => l.PanierId)
             .OnDelete(DeleteBehavior.Cascade);
            b.Navigation(p => p.Lignes).UsePropertyAccessMode(PropertyAccessMode.Field);
        });

        modelBuilder.Entity<LignePanier>(b =>
        {
            b.ToTable("LignesPanier");
            b.HasKey(l => l.Id);
            b.HasIndex(l => new { l.PanierId, l.ProduitId }).IsUnique();
            b.HasOne(l => l.Produit).WithMany().HasForeignKey(l => l.ProduitId).OnDelete(DeleteBehavior.Restrict);
        });

        // Commandes & LignesCommande
        modelBuilder.Entity<Commande>(b =>
        {
            b.ToTable("Commandes");
            b.HasKey(c => c.Id);
            b.Property(c => c.Numero).IsRequired().HasMaxLength(40);
            b.HasIndex(c => c.Numero).IsUnique();
            b.Property(c => c.NomClient).IsRequired().HasMaxLength(150);
            b.Property(c => c.CourrielClient).IsRequired().HasMaxLength(200);
            b.Property(c => c.Statut).HasConversion<string>().HasMaxLength(30);
            b.Property(c => c.ModeLivraison).HasConversion<string>().HasMaxLength(20);
            b.Property(c => c.Resolution).HasConversion<string>().HasMaxLength(20);
            b.Property(c => c.SousTotal).HasPrecision(10, 2);
            b.Property(c => c.Tps).HasPrecision(10, 2);
            b.Property(c => c.Tvq).HasPrecision(10, 2);
            b.Property(c => c.FraisLivraison).HasPrecision(10, 2);
            b.Property(c => c.Total).HasPrecision(10, 2);
            b.Property(c => c.ReferencePaiement).IsRequired().HasMaxLength(80);
            b.Property(c => c.CarteDerniersChiffres).IsRequired().HasMaxLength(10);
            b.Property(c => c.Transporteur).HasMaxLength(80);
            b.Property(c => c.NumeroSuivi).HasMaxLength(80);

            b.OwnsOne(c => c.Adresse, a =>
            {
                a.Property(x => x.Libelle).HasColumnName("AdresseLibelle").IsRequired().HasMaxLength(80);
                a.Property(x => x.Rue).HasColumnName("AdresseRue").IsRequired().HasMaxLength(200);
                a.Property(x => x.Ville).HasColumnName("AdresseVille").IsRequired().HasMaxLength(100);
                a.Property(x => x.CodePostal).HasColumnName("AdresseCodePostal").IsRequired().HasMaxLength(20);
                a.Property(x => x.Pays).HasColumnName("AdressePays").IsRequired().HasMaxLength(80);
            });

            b.OwnsOne(c => c.Remboursement, r =>
            {
                r.Property(x => x.Montant).HasColumnName("RemboursementMontant").HasPrecision(10, 2);
                r.Property(x => x.Motif).HasColumnName("RemboursementMotif").HasMaxLength(250);
                r.Property(x => x.Statut).HasColumnName("RemboursementStatut").HasConversion<string>().HasMaxLength(20);
                r.Property(x => x.DateEffectue).HasColumnName("RemboursementDateEffectue");
            });

            b.HasOne<Client>().WithMany().HasForeignKey(c => c.ClientId).OnDelete(DeleteBehavior.Restrict);
            b.HasMany(c => c.Lignes)
             .WithOne()
             .HasForeignKey(l => l.CommandeId)
             .OnDelete(DeleteBehavior.Cascade);
            b.Navigation(c => c.Lignes).UsePropertyAccessMode(PropertyAccessMode.Field);
        });

        modelBuilder.Entity<LigneCommande>(b =>
        {
            b.ToTable("LignesCommande");
            b.HasKey(l => l.Id);
            b.Property(l => l.Nom).IsRequired().HasMaxLength(250);
            b.Property(l => l.PrixUnitaire).HasPrecision(10, 2);
        });

        // MessagesPartenaires
        modelBuilder.Entity<MessagePartenaire>(b =>
        {
            b.ToTable("MessagesPartenaires");
            b.HasKey(m => m.Id);
            b.Property(m => m.NumeroCommande).IsRequired().HasMaxLength(40);
            b.HasIndex(m => m.NumeroCommande);
            b.Property(m => m.Partenaire).HasConversion<string>().HasMaxLength(30);
            b.Property(m => m.Direction).HasConversion<string>().HasMaxLength(20);
            b.Property(m => m.Type).IsRequired().HasMaxLength(80);
            b.Property(m => m.Contenu).IsRequired().HasMaxLength(4000);
        });
    }
}

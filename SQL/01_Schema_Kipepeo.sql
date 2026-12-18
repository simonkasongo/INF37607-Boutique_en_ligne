IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE TABLE [Categories] (
        [Id] int NOT NULL IDENTITY,
        [Nom] nvarchar(120) NOT NULL,
        [Icone] nvarchar(16) NOT NULL,
        CONSTRAINT [PK_Categories] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE TABLE [Clients] (
        [Id] int NOT NULL IDENTITY,
        [Nom] nvarchar(150) NOT NULL,
        [Courriel] nvarchar(200) NOT NULL,
        [MotDePasseHash] nvarchar(300) NOT NULL,
        [Telephone] nvarchar(40) NOT NULL,
        CONSTRAINT [PK_Clients] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE TABLE [MessagesPartenaires] (
        [Id] int NOT NULL IDENTITY,
        [NumeroCommande] nvarchar(40) NOT NULL,
        [Partenaire] nvarchar(30) NOT NULL,
        [Direction] nvarchar(20) NOT NULL,
        [Type] nvarchar(80) NOT NULL,
        [Contenu] nvarchar(4000) NOT NULL,
        [DateMessage] datetime2 NOT NULL,
        CONSTRAINT [PK_MessagesPartenaires] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE TABLE [SousCategories] (
        [Id] int NOT NULL IDENTITY,
        [CategorieId] int NOT NULL,
        [Nom] nvarchar(120) NOT NULL,
        CONSTRAINT [PK_SousCategories] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_SousCategories_Categories_CategorieId] FOREIGN KEY ([CategorieId]) REFERENCES [Categories] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE TABLE [Adresses] (
        [Id] int NOT NULL IDENTITY,
        [ClientId] int NOT NULL,
        [Libelle] nvarchar(80) NOT NULL,
        [Rue] nvarchar(200) NOT NULL,
        [Ville] nvarchar(100) NOT NULL,
        [CodePostal] nvarchar(20) NOT NULL,
        [Pays] nvarchar(80) NOT NULL,
        [EstPrincipale] bit NOT NULL,
        CONSTRAINT [PK_Adresses] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Adresses_Clients_ClientId] FOREIGN KEY ([ClientId]) REFERENCES [Clients] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE TABLE [Commandes] (
        [Id] int NOT NULL IDENTITY,
        [Numero] nvarchar(40) NOT NULL,
        [ClientId] int NOT NULL,
        [NomClient] nvarchar(150) NOT NULL,
        [CourrielClient] nvarchar(200) NOT NULL,
        [DateCommande] datetime2 NOT NULL,
        [Statut] nvarchar(30) NOT NULL,
        [ModeLivraison] nvarchar(20) NOT NULL,
        [SousTotal] decimal(10,2) NOT NULL,
        [Tps] decimal(10,2) NOT NULL,
        [Tvq] decimal(10,2) NOT NULL,
        [FraisLivraison] decimal(10,2) NOT NULL,
        [Total] decimal(10,2) NOT NULL,
        [AdresseLibelle] nvarchar(80) NOT NULL,
        [AdresseRue] nvarchar(200) NOT NULL,
        [AdresseVille] nvarchar(100) NOT NULL,
        [AdresseCodePostal] nvarchar(20) NOT NULL,
        [AdressePays] nvarchar(80) NOT NULL,
        [ReferencePaiement] nvarchar(80) NOT NULL,
        [CarteDerniersChiffres] nvarchar(10) NOT NULL,
        [PretePourExpedition] bit NOT NULL,
        [TransporteursEssayes] int NOT NULL,
        [Transporteur] nvarchar(80) NULL,
        [NumeroSuivi] nvarchar(80) NULL,
        [DateLivraisonPrevue] datetime2 NULL,
        [TentativesLivraison] int NOT NULL,
        [DelaiReponseJusqua] datetime2 NULL,
        [Resolution] nvarchar(20) NULL,
        [RemboursementMontant] decimal(10,2) NULL,
        [RemboursementMotif] nvarchar(250) NULL,
        [RemboursementStatut] nvarchar(20) NULL,
        [RemboursementDateEffectue] datetime2 NULL,
        CONSTRAINT [PK_Commandes] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Commandes_Clients_ClientId] FOREIGN KEY ([ClientId]) REFERENCES [Clients] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE TABLE [Paniers] (
        [Id] int NOT NULL IDENTITY,
        [ClientId] int NOT NULL,
        [RowVersion] rowversion NOT NULL,
        CONSTRAINT [PK_Paniers] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Paniers_Clients_ClientId] FOREIGN KEY ([ClientId]) REFERENCES [Clients] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE TABLE [Produits] (
        [Id] int NOT NULL IDENTITY,
        [Reference] nvarchar(50) NOT NULL,
        [Nom] nvarchar(250) NOT NULL,
        [Description] nvarchar(2000) NOT NULL,
        [Prix] decimal(10,2) NOT NULL,
        [ImageUrl] nvarchar(500) NOT NULL,
        [Marque] nvarchar(120) NULL,
        [Note] decimal(3,1) NOT NULL,
        [Stock] int NOT NULL,
        [CategorieId] int NOT NULL,
        [SousCategorieId] int NOT NULL,
        [RowVersion] rowversion NOT NULL,
        CONSTRAINT [PK_Produits] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Produits_Categories_CategorieId] FOREIGN KEY ([CategorieId]) REFERENCES [Categories] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Produits_SousCategories_SousCategorieId] FOREIGN KEY ([SousCategorieId]) REFERENCES [SousCategories] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE TABLE [LignesCommande] (
        [Id] int NOT NULL IDENTITY,
        [CommandeId] int NOT NULL,
        [ProduitId] int NOT NULL,
        [Nom] nvarchar(250) NOT NULL,
        [PrixUnitaire] decimal(10,2) NOT NULL,
        [Quantite] int NOT NULL,
        [Indisponible] bit NOT NULL,
        [Rembourse] bit NOT NULL,
        CONSTRAINT [PK_LignesCommande] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_LignesCommande_Commandes_CommandeId] FOREIGN KEY ([CommandeId]) REFERENCES [Commandes] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE TABLE [LignesPanier] (
        [Id] int NOT NULL IDENTITY,
        [PanierId] int NOT NULL,
        [ProduitId] int NOT NULL,
        [Quantite] int NOT NULL,
        CONSTRAINT [PK_LignesPanier] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_LignesPanier_Paniers_PanierId] FOREIGN KEY ([PanierId]) REFERENCES [Paniers] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_LignesPanier_Produits_ProduitId] FOREIGN KEY ([ProduitId]) REFERENCES [Produits] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Adresses_ClientId] ON [Adresses] ([ClientId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Categories_Nom] ON [Categories] ([Nom]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Clients_Courriel] ON [Clients] ([Courriel]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Commandes_ClientId] ON [Commandes] ([ClientId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Commandes_Numero] ON [Commandes] ([Numero]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_LignesCommande_CommandeId] ON [LignesCommande] ([CommandeId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_LignesPanier_PanierId_ProduitId] ON [LignesPanier] ([PanierId], [ProduitId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_LignesPanier_ProduitId] ON [LignesPanier] ([ProduitId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_MessagesPartenaires_NumeroCommande] ON [MessagesPartenaires] ([NumeroCommande]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Paniers_ClientId] ON [Paniers] ([ClientId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Produits_CategorieId] ON [Produits] ([CategorieId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Produits_Reference] ON [Produits] ([Reference]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Produits_SousCategorieId] ON [Produits] ([SousCategorieId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_SousCategories_CategorieId_Nom] ON [SousCategories] ([CategorieId], [Nom]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261207224322_InitialCreate'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261207224322_InitialCreate', N'10.0.15');
END;

COMMIT;
GO


-- ============================================================================
-- Kipepeo (INF37607 - TP3) : Script de vérification et requêtes de contrôle
-- Base de données : KipepeoDb (SQL Server / LocalDB)
-- Note : Le schéma complet est créé par 01_Schema_Kipepeo.sql (généré par EF Core).
--        Les 15 catégories, 337 produits et le compte démo (kass0007@uqar.ca / demo1234)
--        sont initialisés automatiquement au premier démarrage du serveur (SeedData).
-- ============================================================================

USE KipepeoDb;
GO

-- 1. Comptage des enregistrements par table
SELECT 'Categories'          AS TableNom, COUNT(*) AS NbLignes FROM dbo.Categories
UNION ALL SELECT 'SousCategories',       COUNT(*) FROM dbo.SousCategories
UNION ALL SELECT 'Produits',             COUNT(*) FROM dbo.Produits
UNION ALL SELECT 'Clients',              COUNT(*) FROM dbo.Clients
UNION ALL SELECT 'Adresses',             COUNT(*) FROM dbo.Adresses
UNION ALL SELECT 'Paniers',              COUNT(*) FROM dbo.Paniers
UNION ALL SELECT 'LignesPanier',         COUNT(*) FROM dbo.LignesPanier
UNION ALL SELECT 'Commandes',            COUNT(*) FROM dbo.Commandes
UNION ALL SELECT 'LignesCommande',       COUNT(*) FROM dbo.LignesCommande
UNION ALL SELECT 'MessagesPartenaires',  COUNT(*) FROM dbo.MessagesPartenaires;
GO

-- 2. Aperçu des comptes et adresses
SELECT c.Id, c.Nom, c.Courriel, c.Telephone, a.Libelle, a.Rue, a.Ville, a.CodePostal, a.EstPrincipale
FROM dbo.Clients c
LEFT JOIN dbo.Adresses a ON a.ClientId = c.Id;
GO

-- 3. Aperçu des dernières commandes et de leur statut
SELECT TOP 20 Numero, NomClient, DateCommande, Statut, ModeLivraison, SousTotal, Tps, Tvq, FraisLivraison, Total,
              Transporteur, NumeroSuivi, DateLivraisonPrevue, RemboursementMontant, RemboursementStatut
FROM dbo.Commandes
ORDER BY DateCommande DESC;
GO

-- 4. Journal des échanges avec les partenaires
SELECT TOP 50 NumeroCommande, Partenaire, Direction, Type, Contenu, DateMessage
FROM dbo.MessagesPartenaires
ORDER BY Id DESC;
GO

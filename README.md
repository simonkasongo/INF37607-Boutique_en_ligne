# Kipepeo – Boutique en ligne (INF37607 – TP3)

Application Web full-stack de commerce électronique développée pour le **TP3** du cours *INF37607 – Génie logiciel du commerce électronique* (UQAR, Automne 2026).

---

## Architecture

### Back-End : ASP.NET Core Web API (.NET 10) – Clean Architecture
Situé dans `Back End/Serveur/` (`Serveur.slnx`) :
- **`SharedKernel`** : abstractions réutilisables (`BaseEntity`, `ValueObject`, `IAggregateRoot`, `ISpecification<T>`, `BaseSpecification<T>`, `IRepository<T>`, `IAsyncRepository<T>`).
- **`Core`** : entités et agrégats (`Client`, `Adresse`, `Categorie`, `SousCategorie`, `Produit`, `Panier`, `LignePanier`, `Commande`, `LigneCommande`, `Remboursement`, `MessagePartenaire`), objet-valeur (`AdresseLivraison`), règles de tarification (TPS 5 %, TVQ 9,975 %, livraison 8 \$ / 15 \$), spécifications, contrats (`IPaymentService`, `IEmailService`, `IPublicationXmlService`, `IPasswordHasher`, `ITokenGenerator`) et services applicatifs (`AuthService`, `ProfilService`, `CatalogueService`, `PanierService`, `CommandeService`, `ProcessusPartenaireService`). Indépendant d’EF Core, des contrôleurs et du système de fichiers.
- **`Infrastructure`** : `KipepeoDbContext` (EF Core + SQL Server), `EfRepository<T>`, `SpecificationEvaluator<T>`, migrations EF Core, `SeedData` (15 catégories, 337 produits, compte démo), services concrets (`Pbkdf2PasswordHasher`, `JwtTokenGenerator`, `SimulatedPaymentService`, `FileEmailService`, `FileXmlPublicationService`) et `DelaiReponseWorker` (expiration automatique 24 h).
- **`Serveur`** : contrôleurs REST (`AuthController`, `ProfilController`, `CatalogueController`, `PanierController`, `CommandesController`, `PartenairesController`), authentification JWT Bearer, CORS et configuration (`Program.cs`, `appsettings.json`).

### Front-End : React + TypeScript + Tailwind CSS – Patron MVVM
Situé dans `Front End/` (voir `Front End/README.md` pour le détail) :
- **`src/models/`** : types TypeScript des DTO.
- **`src/services/`** : appels HTTP REST/JSON (`apiClient.ts` + un service par ressource).
- **`src/viewmodels/`** : état de présentation, actions et gestion d’erreurs (hooks/stores MVVM).
- **`src/views/` & `src/components/`** : vues et composants purement présentationnels.

---

## Démarrage rapide

### Prérequis
- **.NET 10 SDK** (ou supérieur) + **SQL Server LocalDB** (`MSSQLLocalDB`)
- **Node.js** (v20+ recommandé) et `npm`

### 1. Base de données SQL Server
```powershell
sqllocaldb start MSSQLLocalDB
```
La base `KipepeoDb` est créée et initialisée automatiquement au démarrage de l’API via `db.Database.MigrateAsync()` et `SeedData`.
Les scripts SQL sont également disponibles dans `SQL/` :
- `SQL/01_Schema_Kipepeo.sql` : script idempotent de création du schéma complet.
- `SQL/02_Verification_Kipepeo.sql` : requêtes de contrôle des tables.

### 2. Lancer le serveur (Back-End)
```powershell
cd "Back End\Serveur\Serveur"
dotnet run --urls http://localhost:5235
```
- API disponible sur `http://localhost:5235/api`
- OpenAPI (dev) : `http://localhost:5235/openapi/v1.json`
- Fichiers XML de préparation déposés dans `Back End/Serveur/Serveur/Sorties/Xml/`
- Courriels simulés déposés dans `Back End/Serveur/Serveur/Sorties/Courriels/`

### 3. Lancer le client Web (Front-End)
```powershell
cd "Front End"
npm install
npm run dev
```
- Client Web disponible sur `http://localhost:5173`
- Simulateur de partenaires accessible sur `http://localhost:5173/simulateur` (lien dans le pied de page)

---

## Identifiants et cartes de test

- **Compte démo pré-créé** : `kass0007@uqar.ca` / `demo1234` (avec 2 adresses : Domicile et Bureau)
- **Carte acceptée** : `4242 4242 4242 4242` (expiration future, ex. `12/29`, CVV `123`)
- **Carte refusée (HTTP 402)** : `4000 0000 0000 0002` (conserve le panier et autorise une nouvelle tentative)

---

## Contrat API
Voir [API_CONTRAT.md](./API_CONTRAT.md) pour la liste complète des endpoints REST/JSON et des routes du simulateur de partenaires.

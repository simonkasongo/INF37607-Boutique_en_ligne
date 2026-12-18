# Kipepeo — Client Web React (MVVM)

Client Web du TP3 (INF37607 — Génie logiciel du commerce électronique), développé avec **React 18**, **TypeScript**, **Vite**, **Tailwind CSS**, **React Router** et **Zustand**, connecté à l'API REST Kipepeo (`http://localhost:5235/api`).

## Architecture MVVM

Le projet applique strictement le patron **Model – View – ViewModel (MVVM)** complété par une couche **Services** dédiée aux appels HTTP REST :

```
┌────────────────────┐      état réactif & actions      ┌─────────────────────────┐
│       View         │ ◄──────────────────────────────► │       ViewModel         │
│  src/views/        │      (hooks Zustand)             │  src/viewmodels/        │
│  src/components/   │                                  │  (validation, état UI,  │
└────────────────────┘                                  │   orchestration)        │
         │                                              └────────────┬────────────┘
         │ types / formatage                                         │ appels REST
         ▼                                                           ▼
┌────────────────────┐                                  ┌─────────────────────────┐
│       Model        │ ◄─────────────────────────────── │        Service          │
│  src/models/       │         DTO TypeScript           │  src/services/          │
│  (contrats DTO)    │                                  │  (fetch, JWT, erreurs)  │
└────────────────────┘                                  └─────────────────────────┘
```

### Règles de séparation
- Les **Views** (`src/views/`, `src/components/`) sont purement présentationnelles : elles n'appellent jamais `fetch` ni `src/services/` directement et consomment uniquement les ViewModels.
- Les **ViewModels** (`src/viewmodels/`) gèrent l'état réactif (stores Zustand), les validations client (Luhn, expiration `MM/AA`, CVV, adresse, courriel), le polling automatique des commandes (~5 s) et l'orchestration des appels aux Services.
- Les **Services** (`src/services/`) encapsulent toutes les requêtes HTTP vers l'API REST, l'injection du jeton `Authorization: Bearer <jwt>` et la normalisation des erreurs (`ApiError`, 401/402/409).
- Les **Models** (`src/models/`) définissent les types TypeScript correspondant au contrat REST/JSON (`TP3/Code/API_CONTRAT.md`).

## Structure des dossiers

```
src/
├── models/       # Types TypeScript (DTO produits, panier, commandes, profil, simulateur)
├── services/     # Client HTTP centralisé (apiClient.ts) et services REST par domaine
├── viewmodels/   # Stores Zustand (auth, catalogue, panier, checkout, commandes, compte, simulateur, toasts) + validation.ts
├── views/        # Pages principales (Catalogue, Panier, Checkout, Confirmation, Commandes, Compte, Simulateur)
├── components/   # Composants réutilisables (Header, CategoryBar, Footer, Modals, ProduitCard, Totaux, Forms, Toasts)
├── utils/        # Fonctions utilitaires de présentation (formatage monétaire CAD, dates, libellés de statuts)
├── App.tsx       # Routage (React Router) et assemblage global
└── main.tsx      # Point d'entrée React
```

## Installation et démarrage

### Prérequis
- **Node.js 18+** et **npm**
- Le serveur Back End Kipepeo démarré sur `http://localhost:5235` (configurable via `.env`, voir `.env.example` : `VITE_API_URL=http://localhost:5235/api`).

### Commandes

```powershell
# Installer les dépendances
npm install

# Lancer le serveur de développement (http://localhost:5173)
npm run dev

# Vérifier les types TypeScript et produire le build de production
npm run build

# Prévisualiser le build de production
npm run preview
```

## Routes principales
- `/` — Catalogue paginé, recherche, filtres par rayons/sous-catégories, tri et fiche produit
- `/panier` — Panier actif (invité en `localStorage` puis fusionné côté serveur à la connexion)
- `/checkout` — Commande en 2 étapes (adresse/livraison puis récapitulatif/paiement avec gestion 409 et 402)
- `/confirmation` — Confirmation de commande et aperçu du courriel
- `/commandes` — Commandes en cours et historique (actualisation auto ~5 s, suivi, résolution d'indisponibilité, remboursement)
- `/compte` — Profil et carnet d'adresses
- `/simulateur` — Simulateur de partenaires (entrepôt, transporteur, paiement, expiration 24 h, journal et courriels simulés)

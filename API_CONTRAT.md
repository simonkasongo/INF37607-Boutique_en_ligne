# Contrat REST/JSON – API Kipepeo (TP3)

Base URL (dev) : `http://localhost:5235/api` — JSON camelCase. Authentification : `Authorization: Bearer <jwt>` (routes marquées 🔒).
Erreurs : `ProblemDetails`-like `{ "message": "texte en français", "erreurs": { "champ": ["msg"] } | null, "articlesACorriger": [...] | null }`.
Codes : 400 validation, 401 non authentifié, 402 paiement refusé, 404 introuvable, 409 conflit (courriel déjà utilisé, stock insuffisant, état invalide).

## Types
```
AdresseDto      { id, libelle, rue, ville, codePostal, pays, estPrincipale }
AdresseSaisie   { libelle?, rue, ville, codePostal, pays }          // pays par défaut "Canada"
ClientDto       { id, nom, courriel, telephone, adresses: AdresseDto[] }
AuthReponse     { token, client: ClientDto }
CategorieDto    { nom, icone, sousCategories: string[] }
ProduitDto      { id, nom, description, prix, imageUrl, categorie, sousCategorie, marque, note, stock, disponibilite }
                // disponibilite: "EnStock" | "StockFaible" (stock<=5) | "Epuise"
PagedProduits   { items: ProduitDto[], total, page, taille }
LignePanierDto  { produitId, nom, imageUrl, prixUnitaire, quantite, sousTotal, stockDisponible }
PanierDto       { lignes: LignePanierDto[], sousTotal, tps, tvq, taxes, totalAvantLivraison }   // TPS 5 %, TVQ 9,975 %
ArticleACorriger{ produitId, nom, quantiteDemandee, quantiteDisponible }
Recapitulatif   { lignes: LignePanierDto[], adresse: AdresseSaisie, modeLivraison, libelleLivraison, delaiLivraison,
                  fraisLivraison, sousTotal, tps, tvq, taxes, total }
LigneCommandeDto{ produitId, nom, prixUnitaire, quantite, sousTotal, indisponible, rembourse }
RemboursementDto{ montant, statut /* "EnCours" | "Effectue" */, motif }
CommandeDto     { numero, date, statut /* Confirmee|EnPreparation|Expediee|Livree|Annulee */, sousTotal, tps, tvq,
                  fraisLivraison, total, modeLivraison /* standard|express */, libelleLivraison, delaiLivraison,
                  adresse: AdresseSaisie, lignes: LigneCommandeDto[], numeroSuivi?, transporteur?, dateLivraisonPrevue?,
                  actionRequise: bool, delaiReponseJusqua?, resolution?: "Partielle"|"Annulation",
                  remboursement?: RemboursementDto, courrielConfirmation }
CarteSaisie     { titulaire, numero, expiration /* MM/AA */, cvv, type /* "credit" | "debit" */ }
```

## Authentification
| Méthode | Route | Corps | Réponse |
|---|---|---|---|
| POST | `/auth/inscription` | `{ nom, courriel, motDePasse, telephone, adresse: AdresseSaisie }` | 201 `AuthReponse` ; 409 si courriel déjà utilisé |
| POST | `/auth/connexion` | `{ courriel, motDePasse }` | 200 `AuthReponse` ; 401 identifiants invalides |

## Profil 🔒
| GET | `/profil` | | `ClientDto` |
| PUT | `/profil` | `{ nom, courriel, telephone, motDePasse? }` | `ClientDto` (409 courriel pris) |
| GET | `/profil/adresses` | | `AdresseDto[]` |
| POST | `/profil/adresses` | `AdresseSaisie + { estPrincipale? }` | 201 `AdresseDto` |
| PUT | `/profil/adresses/{id}` | idem | `AdresseDto` |
| DELETE | `/profil/adresses/{id}` | | 204 (une adresse principale est conservée automatiquement) |

## Catalogue (public)
| GET | `/categories` | | `CategorieDto[]` |
| GET | `/produits?q=&categorie=&sousCategorie=&page=1&taille=24&tri=pertinence|prixAsc|prixDesc|note` | | `PagedProduits` |
| GET | `/produits/{id}` | | `ProduitDto` |

## Panier 🔒 (un seul panier actif par compte, persistant côté serveur)
| GET | `/panier` | | `PanierDto` |
| POST | `/panier/lignes` | `{ produitId, quantite }` | `PanierDto` (additionne ; plafonné au stock) |
| PUT | `/panier/lignes/{produitId}` | `{ quantite }` | `PanierDto` |
| DELETE | `/panier/lignes/{produitId}` | | `PanierDto` |
| DELETE | `/panier` | | `PanierDto` (vide) |
| POST | `/panier/fusion` | `{ lignes: [{ produitId, quantite }] }` | `PanierDto` (fusion du panier invité à la connexion) |

## Commande et paiement 🔒
Corps commun `DonneesCommande` : `{ adresseId?: number, nouvelleAdresse?: AdresseSaisie, enregistrerAdresse?: bool, modeLivraison: "standard"|"express" }`
| POST | `/commandes/recapitulatif` | `DonneesCommande` | 200 `Recapitulatif` ; 409 `{ message, articlesACorriger }` si stock insuffisant ; 400 si panier vide |
| POST | `/commandes/paiement` | `DonneesCommande + { carte: CarteSaisie }` | 201 `CommandeDto` (confirmée, panier vidé, courriel envoyé, XML déposé) ; 402 `{ message }` si refusé (panier conservé) ; 409 stock |
| GET | `/commandes?portee=encours|historique` | | `CommandeDto[]` (encours = Confirmee/EnPreparation/Expediee ; historique = Livree/Annulee) |
| GET | `/commandes/{numero}` | | `CommandeDto` |
| POST | `/commandes/{numero}/resolution` | `{ choix: "partielle" | "annulation" }` | `CommandeDto` |

Cartes de test : Luhn valide requis. `4242 4242 4242 4242` accepté ; toute carte terminant par `0002` (ex. `4000 0000 0000 0002`) refusée.

## Simulateur de partenaires (sans authentification – démonstration)
Entrepôt `/partenaires/entrepot/{numero}/…` (POST) : `preparation-demarree`, `preparation-terminee`, `produits-indisponibles` `{ produitIds: number[] }`, `colis-retourne`.
Transporteur `/partenaires/transporteur/{numero}/…` (POST) : `prise-en-charge` `{ accepte: bool, transporteur? }`, `expedie` `{ dateLivraisonPrevue? }`, `echec-livraison`, `livre`.
Paiement `/partenaires/paiement/{numero}/remboursement-effectue` (POST).
Système : `/partenaires/delai-reponse-expire/{numero}` (POST, force l'expiration du délai de 24 h), `GET /partenaires/messages?numero=` (journal), `GET /partenaires/commandes` (toutes les commandes, pour le simulateur : `{ numero, statut, client, total, numeroSuivi, actionRequise }[]`), `GET /partenaires/courriels` (courriels simulés : `{ fichier, destinataire, sujet, date, corps }[]`).

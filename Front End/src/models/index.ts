// MODEL — types TypeScript des DTO échangés avec l'API (voir TP3\Code\API_CONTRAT.md).

export interface AdresseDto {
  id: number;
  libelle: string;
  rue: string;
  ville: string;
  codePostal: string;
  pays: string;
  estPrincipale: boolean;
}

export interface AdresseSaisie {
  libelle?: string;
  rue: string;
  ville: string;
  codePostal: string;
  pays: string;
}

export type AdresseSaisieAvecPrincipale = AdresseSaisie & { estPrincipale?: boolean };

export interface ClientDto {
  id: number;
  nom: string;
  courriel: string;
  telephone: string;
  adresses: AdresseDto[];
}

export interface AuthReponse {
  token: string;
  client: ClientDto;
}

export interface InscriptionSaisie {
  nom: string;
  courriel: string;
  motDePasse: string;
  telephone: string;
  adresse: AdresseSaisie;
}

export interface ConnexionSaisie {
  courriel: string;
  motDePasse: string;
}

export interface ProfilSaisie {
  nom: string;
  courriel: string;
  telephone: string;
  motDePasse?: string;
}

export interface CategorieDto {
  nom: string;
  icone: string;
  sousCategories: string[];
}

export type Disponibilite = 'EnStock' | 'StockFaible' | 'Epuise';

export interface ProduitDto {
  id: number;
  nom: string;
  description: string;
  prix: number;
  imageUrl: string;
  categorie: string;
  sousCategorie: string;
  marque: string;
  note: number;
  stock: number;
  disponibilite: Disponibilite;
}

export interface PagedProduits {
  items: ProduitDto[];
  total: number;
  page: number;
  taille: number;
}

export type TriProduits = 'pertinence' | 'prixAsc' | 'prixDesc' | 'note';

export interface FiltresProduits {
  q: string;
  categorie: string;
  sousCategorie: string;
  page: number;
  taille: number;
  tri: TriProduits;
}

export interface LignePanierDto {
  produitId: number;
  nom: string;
  imageUrl: string;
  prixUnitaire: number;
  quantite: number;
  sousTotal: number;
  stockDisponible: number;
}

export interface PanierDto {
  lignes: LignePanierDto[];
  sousTotal: number;
  tps: number;
  tvq: number;
  taxes: number;
  totalAvantLivraison: number;
}

export interface LignePanierSaisie {
  produitId: number;
  quantite: number;
}

export interface ArticleACorriger {
  produitId: number;
  nom: string;
  quantiteDemandee: number;
  quantiteDisponible: number;
}

export type ModeLivraison = 'standard' | 'express';

export interface DonneesCommande {
  adresseId?: number;
  nouvelleAdresse?: AdresseSaisie;
  enregistrerAdresse?: boolean;
  modeLivraison: ModeLivraison;
}

export interface Recapitulatif {
  lignes: LignePanierDto[];
  adresse: AdresseSaisie;
  modeLivraison: ModeLivraison;
  libelleLivraison: string;
  delaiLivraison: string;
  fraisLivraison: number;
  sousTotal: number;
  tps: number;
  tvq: number;
  taxes: number;
  total: number;
}

export interface LigneCommandeDto {
  produitId: number;
  nom: string;
  prixUnitaire: number;
  quantite: number;
  sousTotal: number;
  indisponible: boolean;
  rembourse: boolean;
}

export interface RemboursementDto {
  montant: number;
  statut: 'EnCours' | 'Effectue';
  motif: string;
}

export type StatutCommande = 'Confirmee' | 'EnPreparation' | 'Expediee' | 'Livree' | 'Annulee';

export interface CommandeDto {
  numero: string;
  date: string;
  statut: StatutCommande;
  sousTotal: number;
  tps: number;
  tvq: number;
  fraisLivraison: number;
  total: number;
  modeLivraison: ModeLivraison;
  libelleLivraison: string;
  delaiLivraison: string;
  adresse: AdresseSaisie;
  lignes: LigneCommandeDto[];
  numeroSuivi?: string | null;
  transporteur?: string | null;
  dateLivraisonPrevue?: string | null;
  actionRequise: boolean;
  delaiReponseJusqua?: string | null;
  resolution?: 'Partielle' | 'Annulation' | null;
  remboursement?: RemboursementDto | null;
  courrielConfirmation: string;
}

export type PorteeCommandes = 'encours' | 'historique';
export type ChoixResolution = 'partielle' | 'annulation';

export interface CarteSaisie {
  titulaire: string;
  numero: string;
  expiration: string;
  cvv: string;
  type: 'credit' | 'debit';
}

// --- Simulateur de partenaires ---
export interface CommandePartenaire {
  numero: string;
  statut: string;
  client: string;
  total: number;
  numeroSuivi?: string | null;
  actionRequise: boolean;
}

export interface CourrielSimule {
  fichier: string;
  destinataire: string;
  sujet: string;
  date: string;
  corps: string;
}

/** Structure du journal non précisée par le contrat : on l'affiche de façon générique. */
export type MessagePartenaire = Record<string, unknown>;

// --- Erreurs API ---
export interface ErreurApiCorps {
  message?: string;
  erreurs?: Record<string, string[]> | null;
  articlesACorriger?: ArticleACorriger[] | null;
}

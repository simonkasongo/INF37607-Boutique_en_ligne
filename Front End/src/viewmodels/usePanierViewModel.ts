// VIEWMODEL — Panier. Invité : localStorage (aucune donnée métier serveur); connecté : panier serveur.
import { create } from 'zustand';
import type { LignePanierDto, PanierDto, ProduitDto } from '../models';
import { jeton, messageErreur } from '../services/apiClient';
import { panierService } from '../services/panierService';
import { toast } from './useToastViewModel';

const CLE_INVITE = 'kipepeo_panier_invite';
const TPS = 0.05;
const TVQ = 0.09975;
const arrondi = (n: number) => Math.round(n * 100) / 100;

type LigneInvite = Pick<LignePanierDto, 'produitId' | 'nom' | 'imageUrl' | 'prixUnitaire' | 'quantite' | 'stockDisponible'>;

function lireInvite(): LigneInvite[] {
  try {
    const brut = localStorage.getItem(CLE_INVITE);
    return brut ? (JSON.parse(brut) as LigneInvite[]) : [];
  } catch { return []; }
}
const ecrireInvite = (l: LigneInvite[]) => localStorage.setItem(CLE_INVITE, JSON.stringify(l));

/** Affichage seulement : construit un PanierDto à partir des lignes invité. Le serveur reste la référence dès la connexion. */
function construirePanierInvite(lignes: LigneInvite[]): PanierDto {
  const l: LignePanierDto[] = lignes.map((x) => ({ ...x, sousTotal: arrondi(x.prixUnitaire * x.quantite) }));
  const sousTotal = arrondi(l.reduce((s, x) => s + x.sousTotal, 0));
  const tps = arrondi(sousTotal * TPS);
  const tvq = arrondi(sousTotal * TVQ);
  return { lignes: l, sousTotal, tps, tvq, taxes: arrondi(tps + tvq), totalAvantLivraison: arrondi(sousTotal + tps + tvq) };
}

interface PanierState {
  panier: PanierDto;
  chargement: boolean;
  erreur: string | null;

  nombreArticles: () => number;
  charger: () => Promise<void>;
  ajouter: (produit: ProduitDto, quantite: number) => Promise<void>;
  changerQuantite: (produitId: number, quantite: number) => Promise<void>;
  retirer: (produitId: number) => Promise<void>;
  vider: () => Promise<void>;
  fusionnerApresConnexion: () => Promise<void>;
  reinitialiserSession: () => void;
}

const connecte = () => jeton.lire() !== null;

export const usePanierViewModel = create<PanierState>((set, get) => ({
  panier: construirePanierInvite(lireInvite()),
  chargement: false,
  erreur: null,

  nombreArticles: () => get().panier.lignes.reduce((s, l) => s + l.quantite, 0),

  charger: async () => {
    if (!connecte()) { set({ panier: construirePanierInvite(lireInvite()) }); return; }
    set({ chargement: true, erreur: null });
    try {
      set({ panier: await panierService.obtenir() });
    } catch (e) {
      set({ erreur: messageErreur(e) });
    } finally {
      set({ chargement: false });
    }
  },

  ajouter: async (produit, quantite) => {
    if (produit.stock <= 0) { toast.erreur('Ce produit est épuisé.'); return; }
    if (!connecte()) {
      const lignes = lireInvite();
      const ex = lignes.find((l) => l.produitId === produit.id);
      if (ex) ex.quantite = Math.min(ex.quantite + quantite, produit.stock);
      else lignes.push({ produitId: produit.id, nom: produit.nom, imageUrl: produit.imageUrl, prixUnitaire: produit.prix, quantite: Math.min(quantite, produit.stock), stockDisponible: produit.stock });
      ecrireInvite(lignes);
      set({ panier: construirePanierInvite(lignes) });
      toast.succes(`« ${produit.nom} » ajouté au panier.`);
      return;
    }
    try {
      set({ panier: await panierService.ajouter(produit.id, quantite), erreur: null });
      toast.succes(`« ${produit.nom} » ajouté au panier.`);
    } catch (e) { toast.erreur(messageErreur(e)); }
  },

  changerQuantite: async (produitId, quantite) => {
    if (quantite < 1) return get().retirer(produitId);
    if (!connecte()) {
      const lignes = lireInvite().map((l) => l.produitId === produitId ? { ...l, quantite: Math.min(quantite, l.stockDisponible) } : l);
      ecrireInvite(lignes);
      set({ panier: construirePanierInvite(lignes) });
      return;
    }
    try { set({ panier: await panierService.modifierQuantite(produitId, quantite) }); }
    catch (e) { toast.erreur(messageErreur(e)); }
  },

  retirer: async (produitId) => {
    if (!connecte()) {
      const lignes = lireInvite().filter((l) => l.produitId !== produitId);
      ecrireInvite(lignes);
      set({ panier: construirePanierInvite(lignes) });
      return;
    }
    try { set({ panier: await panierService.retirer(produitId) }); }
    catch (e) { toast.erreur(messageErreur(e)); }
  },

  vider: async () => {
    if (!connecte()) { ecrireInvite([]); set({ panier: construirePanierInvite([]) }); return; }
    try { set({ panier: await panierService.vider() }); }
    catch (e) { toast.erreur(messageErreur(e)); }
  },

  fusionnerApresConnexion: async () => {
    const invite = lireInvite();
    try {
      const panier = invite.length
        ? await panierService.fusionner(invite.map((l) => ({ produitId: l.produitId, quantite: l.quantite })))
        : await panierService.obtenir();
      ecrireInvite([]);
      set({ panier, erreur: null });
    } catch (e) {
      set({ erreur: messageErreur(e) });
    }
  },

  /** À la déconnexion : retour à un panier invité (vide, le panier serveur est conservé côté serveur). */
  reinitialiserSession: () => {
    ecrireInvite([]);
    set({ panier: construirePanierInvite([]), erreur: null });
  },
}));

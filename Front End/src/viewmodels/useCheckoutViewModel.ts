// VIEWMODEL — Commande en 2 étapes (adresse/livraison -> récapitulatif + paiement) et confirmation.
import { create } from 'zustand';
import type {
  AdresseSaisie, ArticleACorriger, CarteSaisie, CommandeDto, DonneesCommande, ModeLivraison, Recapitulatif,
} from '../models';
import { ApiError, messageErreur } from '../services/apiClient';
import { commandeService } from '../services/commandeService';
import { profilService } from '../services/profilService';
import { useAuthViewModel } from './useAuthViewModel';
import { useCommandesViewModel } from './useCommandesViewModel';
import { usePanierViewModel } from './usePanierViewModel';
import { validerAdresse, validerCarte, type ErreursChamps } from './validation';

export const OPTIONS_LIVRAISON: { id: ModeLivraison; libelle: string; delai: string; frais: number }[] = [
  { id: 'standard', libelle: 'Livraison standard', delai: '3 à 5 jours ouvrables', frais: 8 },
  { id: 'express', libelle: 'Livraison express', delai: '1 à 2 jours ouvrables', frais: 15 },
];

const adresseVide: AdresseSaisie = { libelle: '', rue: '', ville: '', codePostal: '', pays: 'Canada' };
const carteVide: CarteSaisie = { titulaire: '', numero: '', expiration: '', cvv: '', type: 'credit' };

interface CheckoutState {
  adresseId: number | null;
  nouvelleAdresseActive: boolean;
  nouvelleAdresse: AdresseSaisie;
  enregistrerAdresse: boolean;
  modeLivraison: ModeLivraison;
  erreursAdresse: ErreursChamps;

  recapitulatif: Recapitulatif | null;
  articlesACorriger: ArticleACorriger[];
  chargement: boolean;
  erreur: string | null;

  carte: CarteSaisie;
  erreursCarte: ErreursChamps;
  paiementEnCours: boolean;
  erreurPaiement: string | null;
  commandeConfirmee: CommandeDto | null;

  initialiser: () => void;
  choisirAdresse: (id: number) => void;
  activerNouvelleAdresse: (actif: boolean) => void;
  modifierNouvelleAdresse: (patch: Partial<AdresseSaisie>) => void;
  definirEnregistrer: (v: boolean) => void;
  choisirLivraison: (m: ModeLivraison) => void;
  validerEtape1: () => Promise<boolean>;
  modifierCarte: (patch: Partial<CarteSaisie>) => void;
  payer: () => Promise<boolean>;
  reinitialiser: () => void;
}

function donneesCommande(s: CheckoutState): DonneesCommande {
  const d: DonneesCommande = { modeLivraison: s.modeLivraison };
  if (s.nouvelleAdresseActive) {
    d.nouvelleAdresse = { ...s.nouvelleAdresse, libelle: s.nouvelleAdresse.libelle?.trim() || undefined };
    d.enregistrerAdresse = s.enregistrerAdresse;
  } else if (s.adresseId !== null) {
    d.adresseId = s.adresseId;
  }
  return d;
}

const etatInitial = {
  adresseId: null, nouvelleAdresseActive: false, nouvelleAdresse: adresseVide, enregistrerAdresse: false,
  modeLivraison: 'standard' as ModeLivraison, erreursAdresse: {}, recapitulatif: null, articlesACorriger: [],
  chargement: false, erreur: null, carte: carteVide, erreursCarte: {}, paiementEnCours: false,
  erreurPaiement: null, commandeConfirmee: null,
};

export const useCheckoutViewModel = create<CheckoutState>((set, get) => ({
  ...etatInitial,

  initialiser: () => {
    const adresses = useAuthViewModel.getState().client?.adresses ?? [];
    const principale = adresses.find((a) => a.estPrincipale) ?? adresses[0];
    set({
      ...etatInitial,
      adresseId: principale?.id ?? null,
      nouvelleAdresseActive: adresses.length === 0,
      commandeConfirmee: get().commandeConfirmee,
    });
  },

  choisirAdresse: (id) => set({ adresseId: id, nouvelleAdresseActive: false, erreursAdresse: {} }),
  activerNouvelleAdresse: (actif) => set({ nouvelleAdresseActive: actif, erreursAdresse: {} }),
  modifierNouvelleAdresse: (patch) => set({ nouvelleAdresse: { ...get().nouvelleAdresse, ...patch } }),
  definirEnregistrer: (v) => set({ enregistrerAdresse: v }),
  choisirLivraison: (m) => set({ modeLivraison: m }),

  validerEtape1: async () => {
    const s = get();
    if (s.nouvelleAdresseActive) {
      const e = validerAdresse(s.nouvelleAdresse);
      if (Object.keys(e).length) { set({ erreursAdresse: e }); return false; }
    } else if (s.adresseId === null) {
      set({ erreur: 'Choisissez une adresse de livraison ou saisissez-en une nouvelle.' });
      return false;
    }
    set({ chargement: true, erreur: null, articlesACorriger: [], erreursAdresse: {} });
    try {
      const recapitulatif = await commandeService.recapitulatif(donneesCommande(s));
      set({ recapitulatif, erreurPaiement: null });
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && e.articlesACorriger?.length) {
        set({ articlesACorriger: e.articlesACorriger, erreur: e.message });
      } else {
        set({ erreur: messageErreur(e) });
      }
      return false;
    } finally {
      set({ chargement: false });
    }
  },

  modifierCarte: (patch) => set({ carte: { ...get().carte, ...patch } }),

  payer: async () => {
    const s = get();
    if (s.paiementEnCours) return false;
    const erreursCarte = validerCarte(s.carte);
    set({ erreursCarte, erreurPaiement: null });
    if (Object.keys(erreursCarte).length) return false;
    set({ paiementEnCours: true });
    try {
      const commande = await commandeService.payer(donneesCommande(s), {
        ...s.carte, numero: s.carte.numero.replace(/\s+/g, ''), titulaire: s.carte.titulaire.trim(),
      });
      set({ commandeConfirmee: commande });
      // Rafraîchit panier (vidé côté serveur), commandes et carnet d'adresses.
      await usePanierViewModel.getState().charger();
      void useCommandesViewModel.getState().charger(true);
      if (s.nouvelleAdresseActive && s.enregistrerAdresse) {
        profilService.obtenir().then((c) => useAuthViewModel.getState().definirClient(c)).catch(() => undefined);
      }
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.status === 402) {
        set({ erreurPaiement: `${e.message} Vous pouvez réessayer avec une autre carte. Votre panier a été conservé.` });
      } else if (e instanceof ApiError && e.status === 409 && e.articlesACorriger?.length) {
        set({ articlesACorriger: e.articlesACorriger, erreurPaiement: e.message });
      } else {
        set({ erreurPaiement: messageErreur(e) });
      }
      return false;
    } finally {
      set({ paiementEnCours: false });
    }
  },

  reinitialiser: () => set({ ...etatInitial }),
}));

// VIEWMODEL — Mon compte : profil et carnet d'adresses (ajout / modification / suppression avec confirmation).
import { create } from 'zustand';
import type { AdresseDto, AdresseSaisieAvecPrincipale } from '../models';
import { ApiError, messageErreur } from '../services/apiClient';
import { profilService } from '../services/profilService';
import { toast } from './useToastViewModel';
import { useAuthViewModel } from './useAuthViewModel';
import { aplatirErreurs, courrielValide, validerAdresse, type ErreursChamps } from './validation';

interface CompteState {
  erreurProfil: string | null;
  erreursProfil: ErreursChamps;
  enregistrementProfil: boolean;

  /** null = fermé ; 'nouvelle' = ajout ; AdresseDto = modification */
  adresseEnEdition: AdresseDto | 'nouvelle' | null;
  erreursAdresse: ErreursChamps;
  erreurAdresse: string | null;
  adresseASupprimer: AdresseDto | null;

  enregistrerProfil: (p: { nom: string; courriel: string; telephone: string; motDePasse?: string }) => Promise<void>;
  editerAdresse: (a: AdresseDto | 'nouvelle' | null) => void;
  enregistrerAdresse: (a: AdresseSaisieAvecPrincipale) => Promise<void>;
  demanderSuppression: (a: AdresseDto | null) => void;
  confirmerSuppression: () => Promise<void>;
}

async function rafraichirClient() {
  const client = await profilService.obtenir();
  useAuthViewModel.getState().definirClient(client);
}

export const useCompteViewModel = create<CompteState>((set, get) => ({
  erreurProfil: null,
  erreursProfil: {},
  enregistrementProfil: false,
  adresseEnEdition: null,
  erreursAdresse: {},
  erreurAdresse: null,
  adresseASupprimer: null,

  enregistrerProfil: async (p) => {
    const e: ErreursChamps = {};
    if (!p.nom.trim()) e.nom = 'Le nom est requis.';
    if (!courrielValide(p.courriel)) e.courriel = 'Courriel invalide.';
    if (!p.telephone.trim()) e.telephone = 'Le téléphone est requis.';
    if (p.motDePasse && p.motDePasse.length < 6) e.motDePasse = 'Au moins 6 caractères.';
    if (Object.keys(e).length) { set({ erreursProfil: e, erreurProfil: null }); return; }
    set({ enregistrementProfil: true, erreurProfil: null, erreursProfil: {} });
    try {
      const client = await profilService.modifier({ ...p, motDePasse: p.motDePasse || undefined });
      useAuthViewModel.getState().definirClient(client);
      toast.succes('Profil mis à jour.');
    } catch (err) {
      set({
        erreurProfil: err instanceof ApiError && err.status === 409 ? 'Ce courriel est déjà utilisé par un autre compte.' : messageErreur(err),
        erreursProfil: err instanceof ApiError ? aplatirErreurs(err.erreurs) : {},
      });
    } finally {
      set({ enregistrementProfil: false });
    }
  },

  editerAdresse: (a) => set({ adresseEnEdition: a, erreursAdresse: {}, erreurAdresse: null }),

  enregistrerAdresse: async (a) => {
    const e = validerAdresse(a);
    if (Object.keys(e).length) { set({ erreursAdresse: e }); return; }
    const edition = get().adresseEnEdition;
    try {
      if (edition && edition !== 'nouvelle') await profilService.modifierAdresse(edition.id, a);
      else await profilService.ajouterAdresse(a);
      await rafraichirClient();
      set({ adresseEnEdition: null, erreurAdresse: null, erreursAdresse: {} });
      toast.succes('Adresse enregistrée.');
    } catch (err) {
      set({ erreurAdresse: messageErreur(err), erreursAdresse: err instanceof ApiError ? aplatirErreurs(err.erreurs) : {} });
    }
  },

  demanderSuppression: (a) => set({ adresseASupprimer: a }),

  confirmerSuppression: async () => {
    const a = get().adresseASupprimer;
    if (!a) return;
    try {
      await profilService.supprimerAdresse(a.id);
      await rafraichirClient();
      toast.succes('Adresse supprimée.');
    } catch (err) {
      toast.erreur(messageErreur(err));
    } finally {
      set({ adresseASupprimer: null });
    }
  },
}));

// VIEWMODEL — Authentification : session, modales de connexion/inscription, erreurs.
import { create } from 'zustand';
import type { ClientDto, InscriptionSaisie } from '../models';
import { ApiError, definirGestionnaire401, jeton, messageErreur } from '../services/apiClient';
import { authService } from '../services/authService';
import { profilService } from '../services/profilService';
import { aplatirErreurs, courrielValide, type ErreursChamps } from './validation';
import { toast } from './useToastViewModel';
import { usePanierViewModel } from './usePanierViewModel';
import { useCommandesViewModel } from './useCommandesViewModel';

export type ModaleAuth = 'connexion' | 'inscription' | null;

interface AuthState {
  client: ClientDto | null;
  modale: ModaleAuth;
  chargement: boolean;
  erreur: string | null;
  erreursChamps: ErreursChamps;
  /** Route vers laquelle revenir après une connexion déclenchée par une action protégée. */
  redirection: string | null;

  estConnecte: () => boolean;
  initialiser: () => Promise<void>;
  ouvrirModale: (m: Exclude<ModaleAuth, null>, redirection?: string | null) => void;
  fermerModale: () => void;
  connexion: (courriel: string, motDePasse: string) => Promise<boolean>;
  inscription: (donnees: InscriptionSaisie) => Promise<boolean>;
  deconnexion: () => void;
  definirClient: (c: ClientDto) => void;
  ouvrirSession: (token: string, client: ClientDto) => Promise<void>;
}

export const useAuthViewModel = create<AuthState>((set, get) => ({
  client: null,
  modale: null,
  chargement: false,
  erreur: null,
  erreursChamps: {},
  redirection: null,

  estConnecte: () => get().client !== null,

  initialiser: async () => {
    if (!jeton.lire()) return;
    try {
      const client = await profilService.obtenir();
      set({ client });
      void usePanierViewModel.getState().charger();
      void useCommandesViewModel.getState().charger(true);
    } catch (e) {
      if (!(e instanceof ApiError) || e.status === 401) jeton.effacer();
    }
  },

  ouvrirModale: (modale, redirection = null) => set({ modale, erreur: null, erreursChamps: {}, redirection }),
  fermerModale: () => set({ modale: null, erreur: null, erreursChamps: {}, redirection: null }),

  connexion: async (courriel, motDePasse) => {
    const champs: ErreursChamps = {};
    if (!courrielValide(courriel)) champs.courriel = 'Courriel invalide.';
    if (!motDePasse) champs.motDePasse = 'Le mot de passe est requis.';
    if (Object.keys(champs).length) { set({ erreursChamps: champs, erreur: null }); return false; }
    set({ chargement: true, erreur: null, erreursChamps: {} });
    try {
      const rep = await authService.connexion({ courriel: courriel.trim(), motDePasse });
      await get().ouvrirSession(rep.token, rep.client);
      return true;
    } catch (e) {
      set({ erreur: messageErreur(e), erreursChamps: e instanceof ApiError ? aplatirErreurs(e.erreurs) : {} });
      return false;
    } finally {
      set({ chargement: false });
    }
  },

  inscription: async (donnees) => {
    const champs: ErreursChamps = {};
    if (!donnees.nom.trim()) champs.nom = 'Le nom est requis.';
    if (!courrielValide(donnees.courriel)) champs.courriel = 'Courriel invalide.';
    if (!donnees.telephone.trim()) champs.telephone = 'Le téléphone est requis.';
    if (donnees.motDePasse.length < 6) champs.motDePasse = 'Au moins 6 caractères.';
    const a = donnees.adresse;
    if (!a.rue.trim()) champs.rue = 'La rue est requise.';
    if (!a.ville.trim()) champs.ville = 'La ville est requise.';
    if (!a.codePostal.trim()) champs.codePostal = 'Le code postal est requis.';
    if (Object.keys(champs).length) { set({ erreursChamps: champs, erreur: null }); return false; }
    set({ chargement: true, erreur: null, erreursChamps: {} });
    try {
      const rep = await authService.inscription(donnees);
      await get().ouvrirSession(rep.token, rep.client);
      return true;
    } catch (e) {
      const msg = e instanceof ApiError && e.status === 409
        ? 'Ce courriel est déjà utilisé. Connectez-vous ou utilisez une autre adresse.'
        : messageErreur(e);
      set({ erreur: msg, erreursChamps: e instanceof ApiError ? aplatirErreurs(e.erreurs) : {} });
      return false;
    } finally {
      set({ chargement: false });
    }
  },

  deconnexion: () => {
    jeton.effacer();
    set({ client: null });
    usePanierViewModel.getState().reinitialiserSession();
    useCommandesViewModel.getState().reinitialiser();
    toast.info('Vous êtes déconnecté.');
  },

  definirClient: (client) => set({ client }),

  // Ouvre la session : mémorise le jeton, fusionne le panier invité, charge les commandes.
  ouvrirSession: async (token, client) => {
    jeton.ecrire(token);
    set({ client, modale: null });
    await usePanierViewModel.getState().fusionnerApresConnexion();
    void useCommandesViewModel.getState().charger(true);
    toast.succes(`Bienvenue, ${client.nom} !`);
  },
}));


// Un 401 sur un appel authentifié met fin à la session.
definirGestionnaire401(() => {
  if (useAuthViewModel.getState().client) {
    jeton.effacer();
    useAuthViewModel.setState({ client: null });
    usePanierViewModel.getState().reinitialiserSession();
    toast.erreur('Votre session a expiré. Veuillez vous reconnecter.');
  } else {
    jeton.effacer();
  }
});

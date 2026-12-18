// VIEWMODEL — Commandes en cours / historique, résolution, actualisation automatique (polling).
import { create } from 'zustand';
import type { ChoixResolution, CommandeDto } from '../models';
import { messageErreur } from '../services/apiClient';
import { commandeService } from '../services/commandeService';
import { toast } from './useToastViewModel';

export type OngletCommandes = 'encours' | 'historique';

interface CommandesState {
  encours: CommandeDto[];
  historique: CommandeDto[];
  onglet: OngletCommandes;
  chargement: boolean;
  erreur: string | null;
  resolutionEnCours: string | null;

  actionRequise: () => boolean;
  changerOnglet: (o: OngletCommandes) => void;
  charger: (silencieux?: boolean) => Promise<void>;
  resoudre: (numero: string, choix: ChoixResolution) => Promise<void>;
  /** Démarre l'actualisation périodique (~5 s) ; retourne la fonction d'arrêt. */
  demarrerActualisation: () => () => void;
  reinitialiser: () => void;
}

export const useCommandesViewModel = create<CommandesState>((set, get) => ({
  encours: [],
  historique: [],
  onglet: 'encours',
  chargement: false,
  erreur: null,
  resolutionEnCours: null,

  actionRequise: () => get().encours.some((c) => c.actionRequise),
  changerOnglet: (onglet) => set({ onglet }),

  charger: async (silencieux = false) => {
    if (!silencieux) set({ chargement: true });
    try {
      const [encours, historique] = await Promise.all([
        commandeService.lister('encours'),
        commandeService.lister('historique'),
      ]);
      set({ encours, historique, erreur: null });
    } catch (e) {
      if (!silencieux) set({ erreur: messageErreur(e) });
    } finally {
      if (!silencieux) set({ chargement: false });
    }
  },

  resoudre: async (numero, choix) => {
    set({ resolutionEnCours: numero });
    try {
      await commandeService.resoudre(numero, choix);
      toast.succes(choix === 'partielle' ? 'Expédition partielle confirmée. Un remboursement est en cours.' : 'Commande annulée. Un remboursement est en cours.');
      await get().charger(true);
    } catch (e) {
      toast.erreur(messageErreur(e));
    } finally {
      set({ resolutionEnCours: null });
    }
  },

  demarrerActualisation: () => {
    void get().charger();
    const id = window.setInterval(() => void get().charger(true), 5000);
    return () => window.clearInterval(id);
  },

  reinitialiser: () => set({ encours: [], historique: [], erreur: null }),
}));

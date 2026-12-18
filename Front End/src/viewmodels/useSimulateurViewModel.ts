// VIEWMODEL — Simulateur de partenaires (entrepôt, transporteur, paiement, système).
import { create } from 'zustand';
import type { CommandePartenaire, CourrielSimule, MessagePartenaire } from '../models';
import { messageErreur } from '../services/apiClient';
import { simulateurService } from '../services/simulateurService';
import { toast } from './useToastViewModel';

export type ParamSimulateur = 'produitIds' | 'accepte' | 'transporteur' | 'dateLivraisonPrevue';

export interface ActionPartenaire {
  id: string;
  groupe: 'Entrepôt' | 'Transporteur' | 'Paiement' | 'Système';
  libelle: string;
  /** chemin sous /partenaires, `{numero}` est remplacé */
  chemin: string;
  parametres: ParamSimulateur[];
}

export const ACTIONS_PARTENAIRES: ActionPartenaire[] = [
  { id: 'e1', groupe: 'Entrepôt', libelle: 'Préparation démarrée', chemin: 'entrepot/{numero}/preparation-demarree', parametres: [] },
  { id: 'e2', groupe: 'Entrepôt', libelle: 'Préparation terminée', chemin: 'entrepot/{numero}/preparation-terminee', parametres: [] },
  { id: 'e3', groupe: 'Entrepôt', libelle: 'Produits indisponibles', chemin: 'entrepot/{numero}/produits-indisponibles', parametres: ['produitIds'] },
  { id: 'e4', groupe: 'Entrepôt', libelle: 'Colis retourné', chemin: 'entrepot/{numero}/colis-retourne', parametres: [] },
  { id: 't1', groupe: 'Transporteur', libelle: 'Prise en charge', chemin: 'transporteur/{numero}/prise-en-charge', parametres: ['accepte', 'transporteur'] },
  { id: 't2', groupe: 'Transporteur', libelle: 'Colis expédié', chemin: 'transporteur/{numero}/expedie', parametres: ['dateLivraisonPrevue'] },
  { id: 't3', groupe: 'Transporteur', libelle: 'Échec de livraison', chemin: 'transporteur/{numero}/echec-livraison', parametres: [] },
  { id: 't4', groupe: 'Transporteur', libelle: 'Colis livré', chemin: 'transporteur/{numero}/livre', parametres: [] },
  { id: 'p1', groupe: 'Paiement', libelle: 'Remboursement effectué', chemin: 'paiement/{numero}/remboursement-effectue', parametres: [] },
  { id: 's1', groupe: 'Système', libelle: 'Forcer l’expiration du délai de 24 h', chemin: 'delai-reponse-expire/{numero}', parametres: [] },
];

export interface ParametresSimulateur {
  produitIds: string;
  accepte: boolean;
  transporteur: string;
  dateLivraisonPrevue: string;
}

interface SimulateurState {
  commandes: CommandePartenaire[];
  numeroChoisi: string;
  messages: MessagePartenaire[];
  courriels: CourrielSimule[];
  parametres: ParametresSimulateur;
  chargement: boolean;
  envoiEnCours: string | null;
  erreur: string | null;

  actualiser: () => Promise<void>;
  choisirCommande: (numero: string) => void;
  modifierParametres: (p: Partial<ParametresSimulateur>) => void;
  envoyer: (action: ActionPartenaire) => Promise<void>;
}

export const useSimulateurViewModel = create<SimulateurState>((set, get) => ({
  commandes: [],
  numeroChoisi: '',
  messages: [],
  courriels: [],
  parametres: { produitIds: '', accepte: true, transporteur: '', dateLivraisonPrevue: '' },
  chargement: false,
  envoiEnCours: null,
  erreur: null,

  actualiser: async () => {
    set({ chargement: true });
    try {
      const commandes = await simulateurService.commandes();
      const numero = get().numeroChoisi || commandes[0]?.numero || '';
      const [messages, courriels] = await Promise.all([
        simulateurService.messages(numero || undefined),
        simulateurService.courriels(),
      ]);
      set({ commandes, numeroChoisi: numero, messages, courriels, erreur: null });
    } catch (e) {
      set({ erreur: messageErreur(e) });
    } finally {
      set({ chargement: false });
    }
  },

  choisirCommande: (numeroChoisi) => {
    set({ numeroChoisi });
    simulateurService.messages(numeroChoisi).then((messages) => set({ messages })).catch(() => undefined);
  },

  modifierParametres: (p) => set({ parametres: { ...get().parametres, ...p } }),

  envoyer: async (action) => {
    const { numeroChoisi, parametres } = get();
    if (!numeroChoisi) { toast.erreur('Choisissez d’abord une commande.'); return; }
    const corps: Record<string, unknown> = {};
    if (action.parametres.includes('produitIds')) {
      const ids = parametres.produitIds.split(/[,\s;]+/).filter(Boolean).map(Number);
      if (!ids.length || ids.some((n) => !Number.isInteger(n))) { toast.erreur('Saisissez des identifiants de produits valides (ex. 1, 3).'); return; }
      corps.produitIds = ids;
    }
    if (action.parametres.includes('accepte')) corps.accepte = parametres.accepte;
    if (action.parametres.includes('transporteur') && parametres.transporteur.trim()) corps.transporteur = parametres.transporteur.trim();
    if (action.parametres.includes('dateLivraisonPrevue') && parametres.dateLivraisonPrevue) corps.dateLivraisonPrevue = parametres.dateLivraisonPrevue;
    set({ envoiEnCours: action.id });
    try {
      await simulateurService.envoyer(action.chemin.replace('{numero}', encodeURIComponent(numeroChoisi)), action.parametres.length ? corps : undefined);
      toast.succes(`Message « ${action.libelle} » envoyé pour ${numeroChoisi}.`);
      await get().actualiser();
    } catch (e) {
      toast.erreur(messageErreur(e));
    } finally {
      set({ envoiEnCours: null });
    }
  },
}));

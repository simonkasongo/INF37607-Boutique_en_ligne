// SERVICE — Simulateur de partenaires : /partenaires/... (sans authentification)
import type { CommandePartenaire, CourrielSimule, MessagePartenaire } from '../models';
import { api } from './apiClient';

export const simulateurService = {
  commandes: () => api.get<CommandePartenaire[]>('/partenaires/commandes'),
  messages: (numero?: string) =>
    api.get<MessagePartenaire[]>(`/partenaires/messages${numero ? `?numero=${encodeURIComponent(numero)}` : ''}`),
  courriels: () => api.get<CourrielSimule[]>('/partenaires/courriels'),
  /** Envoie un message de partenaire : chemin relatif sous /partenaires et corps JSON optionnel. */
  envoyer: (chemin: string, corps?: unknown) => api.post<unknown>(`/partenaires/${chemin}`, corps),
};

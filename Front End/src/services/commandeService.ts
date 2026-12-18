// SERVICE — Commandes et paiement : /commandes
import type {
  CarteSaisie, ChoixResolution, CommandeDto, DonneesCommande, PorteeCommandes, Recapitulatif,
} from '../models';
import { api } from './apiClient';

export const commandeService = {
  recapitulatif: (d: DonneesCommande) => api.post<Recapitulatif>('/commandes/recapitulatif', d),
  payer: (d: DonneesCommande, carte: CarteSaisie) => api.post<CommandeDto>('/commandes/paiement', { ...d, carte }),
  lister: (portee: PorteeCommandes) => api.get<CommandeDto[]>(`/commandes?portee=${portee}`),
  obtenir: (numero: string) => api.get<CommandeDto>(`/commandes/${encodeURIComponent(numero)}`),
  resoudre: (numero: string, choix: ChoixResolution) =>
    api.post<CommandeDto>(`/commandes/${encodeURIComponent(numero)}/resolution`, { choix }),
};

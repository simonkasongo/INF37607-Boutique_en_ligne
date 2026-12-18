// SERVICE — Panier serveur : /panier
import type { LignePanierSaisie, PanierDto } from '../models';
import { api } from './apiClient';

export const panierService = {
  obtenir: () => api.get<PanierDto>('/panier'),
  ajouter: (produitId: number, quantite: number) => api.post<PanierDto>('/panier/lignes', { produitId, quantite }),
  modifierQuantite: (produitId: number, quantite: number) => api.put<PanierDto>(`/panier/lignes/${produitId}`, { quantite }),
  retirer: (produitId: number) => api.delete<PanierDto>(`/panier/lignes/${produitId}`),
  vider: () => api.delete<PanierDto>('/panier'),
  fusionner: (lignes: LignePanierSaisie[]) => api.post<PanierDto>('/panier/fusion', { lignes }),
};

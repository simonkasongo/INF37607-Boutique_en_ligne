// SERVICE — Profil et carnet d'adresses : /profil, /profil/adresses
import type { AdresseDto, AdresseSaisieAvecPrincipale, ClientDto, ProfilSaisie } from '../models';
import { api } from './apiClient';

export const profilService = {
  obtenir: () => api.get<ClientDto>('/profil'),
  modifier: (donnees: ProfilSaisie) => api.put<ClientDto>('/profil', donnees),
  adresses: () => api.get<AdresseDto[]>('/profil/adresses'),
  ajouterAdresse: (a: AdresseSaisieAvecPrincipale) => api.post<AdresseDto>('/profil/adresses', a),
  modifierAdresse: (id: number, a: AdresseSaisieAvecPrincipale) => api.put<AdresseDto>(`/profil/adresses/${id}`, a),
  supprimerAdresse: (id: number) => api.delete<void>(`/profil/adresses/${id}`),
};

// SERVICE — Authentification : POST /auth/inscription, POST /auth/connexion
import type { AuthReponse, ConnexionSaisie, InscriptionSaisie } from '../models';
import { api } from './apiClient';

export const authService = {
  inscription: (donnees: InscriptionSaisie) => api.post<AuthReponse>('/auth/inscription', donnees),
  connexion: (donnees: ConnexionSaisie) => api.post<AuthReponse>('/auth/connexion', donnees),
};

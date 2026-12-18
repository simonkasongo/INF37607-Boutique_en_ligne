// SERVICE — client HTTP unique : fetch, jeton Bearer, traduction des erreurs en ApiError.
import type { ArticleACorriger, ErreurApiCorps } from '../models';

export const API_URL: string = (import.meta.env.VITE_API_URL ?? 'http://localhost:5235/api').replace(/\/$/, '');
const CLE_JETON = 'kipepeo_jwt';

export class ApiError extends Error {
  status: number;
  erreurs: Record<string, string[]> | null;
  articlesACorriger: ArticleACorriger[] | null;
  constructor(status: number, message: string, corps?: ErreurApiCorps) {
    super(message);
    this.status = status;
    this.erreurs = corps?.erreurs ?? null;
    this.articlesACorriger = corps?.articlesACorriger ?? null;
  }
}

export const jeton = {
  lire: (): string | null => localStorage.getItem(CLE_JETON),
  ecrire: (t: string): void => localStorage.setItem(CLE_JETON, t),
  effacer: (): void => localStorage.removeItem(CLE_JETON),
};

let surNonAuthentifie: (() => void) | null = null;
/** Enregistré par le ViewModel d'authentification : appelé sur 401 lorsqu'un jeton existait. */
export function definirGestionnaire401(fn: () => void): void {
  surNonAuthentifie = fn;
}

function messageParDefaut(status: number): string {
  switch (status) {
    case 400: return 'Les données saisies sont invalides.';
    case 401: return 'Veuillez vous connecter.';
    case 402: return 'Paiement refusé.';
    case 404: return 'Ressource introuvable.';
    case 409: return 'Conflit : l’opération ne peut pas être effectuée.';
    default: return 'Une erreur est survenue. Veuillez réessayer.';
  }
}

export async function requete<T>(methode: string, chemin: string, corps?: unknown): Promise<T> {
  const entetes: Record<string, string> = { Accept: 'application/json' };
  const t = jeton.lire();
  if (t) entetes.Authorization = `Bearer ${t}`;
  if (corps !== undefined) entetes['Content-Type'] = 'application/json';

  let reponse: Response;
  try {
    reponse = await fetch(`${API_URL}${chemin}`, {
      method: methode,
      headers: entetes,
      body: corps !== undefined ? JSON.stringify(corps) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.');
  }

  if (reponse.ok) {
    if (reponse.status === 204) return undefined as T;
    const texte = await reponse.text();
    return (texte ? JSON.parse(texte) : undefined) as T;
  }

  let contenu: ErreurApiCorps | undefined;
  try {
    contenu = (await reponse.json()) as ErreurApiCorps;
  } catch {
    contenu = undefined;
  }
  if (reponse.status === 401 && t && surNonAuthentifie) surNonAuthentifie();
  throw new ApiError(reponse.status, contenu?.message || messageParDefaut(reponse.status), contenu);
}

export const api = {
  get: <T>(chemin: string) => requete<T>('GET', chemin),
  post: <T>(chemin: string, corps?: unknown) => requete<T>('POST', chemin, corps ?? {}),
  put: <T>(chemin: string, corps?: unknown) => requete<T>('PUT', chemin, corps ?? {}),
  delete: <T>(chemin: string) => requete<T>('DELETE', chemin),
};

export function messageErreur(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Une erreur inattendue est survenue.';
}

// VIEWMODEL — règles de validation côté client (formulaires).
import type { AdresseSaisie, CarteSaisie } from '../models';

export function luhnValide(numero: string): boolean {
  const chiffres = numero.replace(/\s+/g, '');
  if (!/^\d{12,19}$/.test(chiffres)) return false;
  let somme = 0;
  let double = false;
  for (let i = chiffres.length - 1; i >= 0; i--) {
    let n = Number(chiffres[i]);
    if (double) { n *= 2; if (n > 9) n -= 9; }
    somme += n;
    double = !double;
  }
  return somme % 10 === 0;
}

export function expirationValide(exp: string): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(exp.trim());
  if (!m) return false;
  const mois = Number(m[1]);
  const annee = 2000 + Number(m[2]);
  if (mois < 1 || mois > 12) return false;
  const now = new Date();
  // valide jusqu'à la fin du mois d'expiration
  return new Date(annee, mois, 1) > now;
}

export type ErreursChamps = Record<string, string>;

export function validerCarte(c: CarteSaisie): ErreursChamps {
  const e: ErreursChamps = {};
  if (!c.titulaire.trim()) e.titulaire = 'Le nom du titulaire est requis.';
  if (!luhnValide(c.numero)) e.numero = 'Numéro de carte invalide.';
  if (!expirationValide(c.expiration)) e.expiration = 'Date d’expiration invalide ou dépassée (MM/AA).';
  if (!/^\d{3,4}$/.test(c.cvv.trim())) e.cvv = 'CVV invalide (3 ou 4 chiffres).';
  return e;
}

export function validerAdresse(a: AdresseSaisie): ErreursChamps {
  const e: ErreursChamps = {};
  if (!a.rue.trim()) e.rue = 'La rue est requise.';
  if (!a.ville.trim()) e.ville = 'La ville est requise.';
  if (!a.codePostal.trim()) e.codePostal = 'Le code postal est requis.';
  if (!a.pays.trim()) e.pays = 'Le pays est requis.';
  return e;
}

export const courrielValide = (s: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

/** Aplatit les erreurs de validation serveur { champ: [msg] } en { champ: msg }. */
export function aplatirErreurs(erreurs: Record<string, string[]> | null): ErreursChamps {
  const r: ErreursChamps = {};
  if (erreurs) for (const [k, v] of Object.entries(erreurs)) r[k] = v.join(' ');
  return r;
}

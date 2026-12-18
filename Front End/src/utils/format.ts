// Utilitaires de présentation (formatage), sans logique métier.
const monnaie = new Intl.NumberFormat('fr-CA', { style: 'currency', currency: 'CAD' });

export const formatPrix = (n: number): string => monnaie.format(n).replace(/\u00a0/g, ' ');

export function formatDate(iso?: string | null, avecHeure = true): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('fr-CA', avecHeure
    ? { dateStyle: 'medium', timeStyle: 'short' }
    : { dateStyle: 'long' });
}

export const LIBELLES_STATUT: Record<string, string> = {
  Confirmee: 'Confirmée',
  EnPreparation: 'En préparation',
  Expediee: 'Expédiée',
  Livree: 'Livrée',
  Annulee: 'Annulée',
};

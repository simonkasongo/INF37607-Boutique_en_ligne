// VIEW (composant) — bloc de totaux (sous-total, taxes, livraison, total)
import { formatPrix } from '../utils/format';

interface Props {
  sousTotal: number; tps: number; tvq: number;
  fraisLivraison?: number; libelleLivraison?: string;
  total: number; libelleTotal: string;
}
export default function Totaux({ sousTotal, tps, tvq, fraisLivraison, libelleLivraison, total, libelleTotal }: Props) {
  const ligne = (l: string, v: string, fort = false) => (
    <div className={`flex justify-between ${fort ? 'text-base font-extrabold pt-2 border-t border-slate-200' : 'text-sm text-slate-600'}`}><span>{l}</span><span>{v}</span></div>
  );
  return (
    <div className="space-y-1.5">
      {ligne('Sous-total', formatPrix(sousTotal))}
      {ligne('TPS (5 %)', formatPrix(tps))}
      {ligne('TVQ (9,975 %)', formatPrix(tvq))}
      {fraisLivraison !== undefined && ligne(libelleLivraison ?? 'Livraison', formatPrix(fraisLivraison))}
      {ligne(libelleTotal, formatPrix(total), true)}
    </div>
  );
}

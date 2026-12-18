// VIEW (composants) — carte produit, pastille de disponibilité, pagination
import type { Disponibilite, ProduitDto } from '../models';
import { formatPrix } from '../utils/format';

export function DisponibiliteBadge({ d, stock }: { d: Disponibilite; stock: number }) {
  if (d === 'Epuise') return <span className="text-xs font-semibold text-red-600">Épuisé</span>;
  if (d === 'StockFaible') return <span className="text-xs font-semibold text-amber-600">Plus que {stock} en stock</span>;
  return <span className="text-xs font-semibold text-emerald-600">En stock</span>;
}

export function Etoiles({ note }: { note: number }) {
  const n = Math.round(note);
  return <span className="text-amber-400 text-xs" aria-label={`Note ${note} sur 5`}>{'★'.repeat(n)}<span className="text-slate-300">{'★'.repeat(Math.max(0, 5 - n))}</span> <span className="text-slate-500">{note.toFixed(1)}</span></span>;
}

interface CardProps { produit: ProduitDto; onOuvrir: () => void; onAjouter: () => void; }
export function ProduitCard({ produit: p, onOuvrir, onAjouter }: CardProps) {
  return (
    <div className="card overflow-hidden flex flex-col hover:shadow-md transition-shadow">
      <button type="button" onClick={onOuvrir} className="aspect-square bg-white flex items-center justify-center p-4 focus:outline-none">
        <img src={p.imageUrl} alt={p.nom} loading="lazy" className={`max-h-full max-w-full object-contain ${p.disponibilite === 'Epuise' ? 'opacity-40' : ''}`} />
      </button>
      <div className="p-4 flex flex-col gap-1.5 flex-1 border-t border-slate-100">
        <p className="text-[11px] uppercase tracking-wide text-slate-400">{p.marque}</p>
        <button type="button" onClick={onOuvrir} className="text-left text-sm font-semibold text-slate-800 hover:text-blue-700 line-clamp-2">{p.nom}</button>
        <Etoiles note={p.note} />
        <p className="text-lg font-extrabold text-slate-900">{formatPrix(p.prix)}</p>
        <DisponibiliteBadge d={p.disponibilite} stock={p.stock} />
        <button type="button" disabled={p.disponibilite === 'Epuise'} onClick={onAjouter} className="btn-primary mt-auto">Ajouter au panier</button>
      </div>
    </div>
  );
}

interface PagProps { page: number; pages: number; onChange: (p: number) => void; }
export function Pagination({ page, pages, onChange }: PagProps) {
  if (pages <= 1) return null;
  const debut = Math.max(1, Math.min(page - 2, pages - 4));
  const nums = Array.from({ length: Math.min(5, pages) }, (_, i) => debut + i);
  const b = 'px-3 py-1.5 rounded-lg text-sm border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40';
  return (
    <nav className="flex items-center justify-center gap-1.5 mt-8" aria-label="Pagination">
      <button type="button" className={b} disabled={page <= 1} onClick={() => onChange(page - 1)}>‹ Précédent</button>
      {nums.map((n) => (
        <button key={n} type="button" onClick={() => onChange(n)} className={`${b} ${n === page ? '!bg-blue-600 !text-white !border-blue-600' : ''}`}>{n}</button>
      ))}
      <button type="button" className={b} disabled={page >= pages} onClick={() => onChange(page + 1)}>Suivant ›</button>
    </nav>
  );
}

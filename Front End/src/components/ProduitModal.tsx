// VIEW (composant) — fiche produit en modale avec choix de quantité
import { useCatalogueViewModel } from '../viewmodels/useCatalogueViewModel';
import { usePanierViewModel } from '../viewmodels/usePanierViewModel';
import { formatPrix } from '../utils/format';
import { DisponibiliteBadge, Etoiles } from './ProduitParts';
import Modal from './Modal';

export default function ProduitModal() {
  const p = useCatalogueViewModel((s) => s.produitSelectionne);
  const quantite = useCatalogueViewModel((s) => s.quantiteChoisie);
  const fermer = useCatalogueViewModel((s) => s.fermerProduit);
  const changerQuantite = useCatalogueViewModel((s) => s.changerQuantiteChoisie);
  const ajouter = usePanierViewModel((s) => s.ajouter);
  if (!p) return null;
  const epuise = p.disponibilite === 'Epuise';
  return (
    <Modal onClose={fermer} large titre={p.nom}>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-100 rounded-xl flex items-center justify-center p-6 min-h-[260px]">
          <img src={p.imageUrl} alt={p.nom} className="max-h-80 object-contain" />
        </div>
        <div className="flex flex-col gap-3">
          <p className="text-xs uppercase tracking-wide text-slate-400">{p.marque} · {p.categorie} › {p.sousCategorie}</p>
          <h2 className="text-xl font-bold">{p.nom}</h2>
          <Etoiles note={p.note} />
          <p className="text-3xl font-extrabold">{formatPrix(p.prix)}</p>
          <DisponibiliteBadge d={p.disponibilite} stock={p.stock} />
          <p className="text-sm text-slate-600 leading-relaxed">{p.description}</p>
          {!epuise && (
            <div className="flex items-center gap-3 mt-2">
              <span className="label !mb-0">Quantité</span>
              <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden">
                <button type="button" onClick={() => changerQuantite(quantite - 1)} className="px-3 py-1.5 hover:bg-slate-100" aria-label="Diminuer">−</button>
                <input type="number" min={1} max={p.stock} value={quantite} onChange={(e) => changerQuantite(Number(e.target.value))} className="w-14 text-center text-sm py-1.5 outline-none" />
                <button type="button" onClick={() => changerQuantite(quantite + 1)} className="px-3 py-1.5 hover:bg-slate-100" aria-label="Augmenter">+</button>
              </div>
            </div>
          )}
          <button type="button" disabled={epuise} className="btn-primary mt-2" onClick={async () => { await ajouter(p, quantite); fermer(); }}>
            {epuise ? 'Produit épuisé' : `Ajouter au panier — ${formatPrix(p.prix * quantite)}`}
          </button>
        </div>
      </div>
    </Modal>
  );
}

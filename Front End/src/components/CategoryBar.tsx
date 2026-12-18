// VIEW (composant) — barre de rayons (catégories) avec sous-catégories
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCatalogueViewModel } from '../viewmodels/useCatalogueViewModel';

export default function CategoryBar() {
  const navigate = useNavigate();
  const categories = useCatalogueViewModel((s) => s.categories);
  const filtres = useCatalogueViewModel((s) => s.filtres);
  const choisirCategorie = useCatalogueViewModel((s) => s.choisirCategorie);
  const choisirSous = useCatalogueViewModel((s) => s.choisirSousCategorie);
  const [ouverte, setOuverte] = useState<string | null>(null);

  const actif = 'bg-white/15 text-white';
  const inactif = 'text-slate-300 hover:bg-white/10 hover:text-white';

  return (
    <div className="bg-slate-900 text-white relative" onMouseLeave={() => setOuverte(null)}>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar py-2 text-xs font-medium">
        <button type="button" onClick={() => { choisirCategorie(''); navigate('/'); }}
          className={`px-3 py-1.5 rounded-md whitespace-nowrap transition-colors ${!filtres.categorie ? actif : inactif}`}>
          🛍️ Tous les rayons
        </button>
        {categories.map((c) => (
          <button key={c.nom} type="button"
            onMouseEnter={() => setOuverte(c.sousCategories.length ? c.nom : null)}
            onClick={() => { choisirCategorie(c.nom); navigate('/'); }}
            className={`px-3 py-1.5 rounded-md whitespace-nowrap transition-colors ${filtres.categorie === c.nom ? actif : inactif}`}>
            {c.icone} {c.nom}
          </button>
        ))}
      </div>
      {ouverte && (
        <div className="absolute left-0 right-0 top-full bg-white text-slate-800 shadow-lg border-b border-slate-200 z-40 fade-in">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap gap-2">
            {categories.find((c) => c.nom === ouverte)?.sousCategories.map((sc) => (
              <button key={sc} type="button" onClick={() => { choisirSous(ouverte, sc); setOuverte(null); navigate('/'); }}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-blue-50 hover:text-blue-700">
                {sc}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// VIEW — Catalogue : barre latérale catégories/sous-catégories, tri, recherche active, grille paginée
import { useEffect } from 'react';
import type { TriProduits } from '../models';
import { useCatalogueViewModel } from '../viewmodels/useCatalogueViewModel';
import { usePanierViewModel } from '../viewmodels/usePanierViewModel';
import { ErrorBanner, Spinner } from '../components/Forms';
import { Pagination, ProduitCard } from '../components/ProduitParts';

const OPTIONS_TRI: { valeur: TriProduits; libelle: string }[] = [
  { valeur: 'pertinence', libelle: 'Pertinence' },
  { valeur: 'prixAsc', libelle: 'Prix croissant' },
  { valeur: 'prixDesc', libelle: 'Prix décroissant' },
  { valeur: 'note', libelle: 'Meilleures notes' },
];

export default function CatalogueView() {
  const categories = useCatalogueViewModel((s) => s.categories);
  const resultat = useCatalogueViewModel((s) => s.resultat);
  const filtres = useCatalogueViewModel((s) => s.filtres);
  const chargement = useCatalogueViewModel((s) => s.chargement);
  const erreur = useCatalogueViewModel((s) => s.erreur);
  const nombrePages = useCatalogueViewModel((s) => s.nombrePages);
  const chargerCategories = useCatalogueViewModel((s) => s.chargerCategories);
  const chargerProduits = useCatalogueViewModel((s) => s.chargerProduits);
  const choisirCategorie = useCatalogueViewModel((s) => s.choisirCategorie);
  const choisirSousCategorie = useCatalogueViewModel((s) => s.choisirSousCategorie);
  const changerTri = useCatalogueViewModel((s) => s.changerTri);
  const changerPage = useCatalogueViewModel((s) => s.changerPage);
  const reinitialiserFiltres = useCatalogueViewModel((s) => s.reinitialiserFiltres);
  const ouvrirProduit = useCatalogueViewModel((s) => s.ouvrirProduit);
  const ajouterAuPanier = usePanierViewModel((s) => s.ajouter);

  useEffect(() => {
    if (!categories.length) void chargerCategories();
    if (!resultat && !chargement) void chargerProduits();
  }, [categories.length, resultat, chargement, chargerCategories, chargerProduits]);

  const aDesFiltres = Boolean(filtres.q || filtres.categorie || filtres.sousCategorie);
  const pages = nombrePages();

  const titreSection = filtres.q
    ? `Résultats pour « ${filtres.q} »`
    : filtres.sousCategorie
      ? `${filtres.categorie} › ${filtres.sousCategorie}`
      : filtres.categorie || 'Tous les produits';

  return (
    <div className="max-w-[1440px] mx-auto w-full px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6">
      {/* Barre latérale catégories / sous-catégories */}
      <aside className="w-full lg:w-64 shrink-0">
        <div className="card p-4 sticky top-32">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Rayons</h2>
            {aDesFiltres && (
              <button
                type="button"
                onClick={reinitialiserFiltres}
                className="text-xs text-blue-600 hover:underline font-medium"
              >
                Réinitialiser
              </button>
            )}
          </div>
          <nav aria-label="Catégories" className="space-y-1">
            <button
              type="button"
              onClick={() => choisirCategorie('')}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                !filtres.categorie ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              🛍️ Tous les rayons
            </button>
            {categories.map((cat) => {
              const estActive = filtres.categorie === cat.nom;
              return (
                <div key={cat.nom}>
                  <button
                    type="button"
                    onClick={() => choisirCategorie(cat.nom)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-between ${
                      estActive && !filtres.sousCategorie
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : estActive
                          ? 'text-blue-700 font-semibold hover:bg-slate-100'
                          : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{cat.icone} {cat.nom}</span>
                  </button>
                  {estActive && cat.sousCategories.length > 0 && (
                    <div className="ml-4 pl-2 border-l border-slate-200 mt-1 mb-2 space-y-0.5">
                      {cat.sousCategories.map((sc) => (
                        <button
                          key={sc}
                          type="button"
                          onClick={() => choisirSousCategorie(cat.nom, sc)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                            filtres.sousCategorie === sc
                              ? 'bg-blue-600 text-white font-semibold'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          {sc}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Contenu principal */}
      <section className="flex-1 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{titreSection}</h1>
            {resultat && (
              <p className="text-sm text-slate-500 mt-0.5">
                {resultat.total} {resultat.total > 1 ? 'produits trouvés' : 'produit trouvé'}
                {pages > 1 ? ` · Page ${resultat.page} sur ${pages}` : ''}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            {aDesFiltres && (
              <button type="button" onClick={reinitialiserFiltres} className="btn-secondary text-xs">
                Effacer les filtres
              </button>
            )}
            <div className="flex items-center gap-2">
              <label htmlFor="tri-produits" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                Trier par
              </label>
              <select
                id="tri-produits"
                value={filtres.tri}
                onChange={(e) => changerTri(e.target.value as TriProduits)}
                className="input !w-auto text-xs py-1.5"
              >
                {OPTIONS_TRI.map((o) => (
                  <option key={o.valeur} value={o.valeur}>{o.libelle}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {erreur && (
          <div className="mb-4 space-y-2">
            <ErrorBanner>{erreur}</ErrorBanner>
            <button type="button" onClick={() => void chargerProduits()} className="btn-secondary text-xs">
              Réessayer
            </button>
          </div>
        )}

        {chargement && !resultat ? (
          <Spinner texte="Chargement du catalogue…" />
        ) : resultat && resultat.items.length > 0 ? (
          <>
            <div className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 ${chargement ? 'opacity-60 pointer-events-none' : ''}`}>
              {resultat.items.map((p) => (
                <ProduitCard
                  key={p.id}
                  produit={p}
                  onOuvrir={() => ouvrirProduit(p)}
                  onAjouter={() => void ajouterAuPanier(p, 1)}
                />
              ))}
            </div>
            <Pagination
              page={resultat.page}
              pages={pages}
              onChange={(p) => {
                changerPage(p);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </>
        ) : !chargement ? (
          <div className="card p-10 text-center">
            <p className="text-lg font-semibold text-slate-700">Aucun produit ne correspond à votre recherche.</p>
            <p className="text-sm text-slate-500 mt-1">Essayez d’autres mots-clés ou parcourez tous les rayons.</p>
            {aDesFiltres && (
              <button type="button" onClick={reinitialiserFiltres} className="btn-primary mt-4">
                Voir tous les produits
              </button>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}

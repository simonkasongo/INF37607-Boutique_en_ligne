// VIEW — Panier : lignes avec +/- et Retirer, Vider le panier, résumé taxes, passer la commande
import { Link, useNavigate } from 'react-router-dom';
import { useAuthViewModel } from '../viewmodels/useAuthViewModel';
import { usePanierViewModel } from '../viewmodels/usePanierViewModel';
import { formatPrix } from '../utils/format';
import { ErrorBanner, Spinner } from '../components/Forms';
import Totaux from '../components/Totaux';

export default function PanierView() {
  const navigate = useNavigate();
  const client = useAuthViewModel((s) => s.client);
  const ouvrirModale = useAuthViewModel((s) => s.ouvrirModale);
  const panier = usePanierViewModel((s) => s.panier);
  const chargement = usePanierViewModel((s) => s.chargement);
  const erreur = usePanierViewModel((s) => s.erreur);
  const changerQuantite = usePanierViewModel((s) => s.changerQuantite);
  const retirer = usePanierViewModel((s) => s.retirer);
  const vider = usePanierViewModel((s) => s.vider);

  const passerCommande = () => {
    if (client) navigate('/checkout');
    else ouvrirModale('connexion', '/checkout');
  };

  if (chargement && !panier.lignes.length) {
    return (
      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-8">
        <Spinner texte="Chargement du panier…" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900">Mon panier</h1>
        {panier.lignes.length > 0 && (
          <button
            type="button"
            onClick={() => void vider()}
            className="text-sm text-red-600 hover:text-red-700 font-medium hover:underline"
          >
            Vider le panier
          </button>
        )}
      </div>

      {erreur && <div className="mb-4"><ErrorBanner>{erreur}</ErrorBanner></div>}

      {panier.lignes.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-lg font-semibold text-slate-700">Votre panier est vide.</p>
          <p className="text-sm text-slate-500 mt-1">Découvrez nos produits dans le catalogue Kipepeo.</p>
          <Link to="/" className="btn-primary inline-block mt-5">Parcourir le catalogue</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Liste des articles */}
          <div className="lg:col-span-2 card divide-y divide-slate-100">
            {panier.lignes.map((ligne) => {
              const auMax = ligne.quantite >= ligne.stockDisponible;
              return (
                <div key={ligne.produitId} className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="w-20 h-20 rounded-xl border border-slate-100 bg-white flex items-center justify-center p-2 shrink-0">
                    <img src={ligne.imageUrl} alt={ligne.nom} className="max-h-full max-w-full object-contain" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-sm font-semibold text-slate-900">{ligne.nom}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Prix unitaire : {formatPrix(ligne.prixUnitaire)}</p>
                    {ligne.stockDisponible <= 5 && (
                      <p className="text-xs text-amber-600 font-medium mt-1">
                        Stock disponible : {ligne.stockDisponible}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => void retirer(ligne.produitId)}
                      className="text-xs text-red-600 hover:underline font-medium mt-2"
                    >
                      Retirer
                    </button>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto">
                    <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => void changerQuantite(ligne.produitId, ligne.quantite - 1)}
                        className="px-3 py-1.5 text-sm hover:bg-slate-100"
                        aria-label={`Diminuer la quantité de ${ligne.nom}`}
                      >
                        −
                      </button>
                      <span className="w-10 text-center text-sm font-semibold">{ligne.quantite}</span>
                      <button
                        type="button"
                        disabled={auMax}
                        onClick={() => void changerQuantite(ligne.produitId, ligne.quantite + 1)}
                        className="px-3 py-1.5 text-sm hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                        aria-label={`Augmenter la quantité de ${ligne.nom}`}
                      >
                        +
                      </button>
                    </div>
                    <p className="text-base font-bold text-slate-900 min-w-[84px] text-right">
                      {formatPrix(ligne.sousTotal)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Résumé du panier */}
          <aside className="card p-5 space-y-4 sticky top-32">
            <h2 className="text-lg font-bold text-slate-900">Résumé</h2>
            <Totaux
              sousTotal={panier.sousTotal}
              tps={panier.tps}
              tvq={panier.tvq}
              total={panier.totalAvantLivraison}
              libelleTotal="Total avant livraison"
            />
            <p className="text-xs text-slate-500">
              Les frais de livraison (standard ou express) seront ajoutés à l’étape suivante.
            </p>
            <button type="button" onClick={passerCommande} className="btn-primary w-full py-2.5">
              Passer la commande
            </button>
            {!client && (
              <p className="text-xs text-slate-500 text-center">
                Vous serez invité à vous connecter ou créer un compte. Votre panier sera automatiquement conservé.
              </p>
            )}
            <Link to="/" className="block text-center text-xs text-blue-600 hover:underline font-medium">
              ← Continuer mes achats
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}

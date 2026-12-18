// VIEW — Suivi des commandes : onglets en cours / historique, polling auto ~5s, suivi, résolution, remboursement
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { CommandeDto, StatutCommande } from '../models';
import { useAuthViewModel } from '../viewmodels/useAuthViewModel';
import { useCommandesViewModel } from '../viewmodels/useCommandesViewModel';
import { formatDate, formatPrix, LIBELLES_STATUT } from '../utils/format';
import { ErrorBanner, Spinner } from '../components/Forms';

const STYLE_STATUT: Record<StatutCommande, string> = {
  Confirmee: 'bg-blue-100 text-blue-800',
  EnPreparation: 'bg-amber-100 text-amber-800',
  Expediee: 'bg-indigo-100 text-indigo-800',
  Livree: 'bg-emerald-100 text-emerald-800',
  Annulee: 'bg-red-100 text-red-800',
};

function CarteCommande({
  commande: c,
  enResolution,
  onResoudre,
}: {
  commande: CommandeDto;
  enResolution: boolean;
  onResoudre: (choix: 'partielle' | 'annulation') => void;
}) {
  const indisponibles = c.lignes.filter((l) => l.indisponible);

  return (
    <article className={`card p-5 space-y-4 ${c.actionRequise ? 'ring-2 ring-amber-400' : ''}`}>
      {/* En-tête de la commande */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-extrabold text-slate-900">Commande {c.numero}</h2>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${STYLE_STATUT[c.statut] ?? 'bg-slate-100 text-slate-700'}`}>
              {LIBELLES_STATUT[c.statut] ?? c.statut}
            </span>
            {c.actionRequise && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500 text-white">
                Action requise
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Passée le {formatDate(c.date)} · {c.libelleLivraison} ({c.delaiLivraison})
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-extrabold text-slate-900">{formatPrix(c.total)}</p>
          <p className="text-[11px] text-slate-400">Taxes et livraison incluses</p>
        </div>
      </div>

      {/* Suivi transporteur */}
      {(c.numeroSuivi || c.transporteur || c.dateLivraisonPrevue) && (
        <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 px-4 py-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-indigo-950">
          {c.transporteur && <span><strong>Transporteur :</strong> {c.transporteur}</span>}
          {c.numeroSuivi && <span><strong>Numéro de suivi :</strong> <code className="font-mono">{c.numeroSuivi}</code></span>}
          {c.dateLivraisonPrevue && <span><strong>Livraison prévue :</strong> {formatDate(c.dateLivraisonPrevue, false)}</span>}
        </div>
      )}

      {/* Alerte d'action requise (produits indisponibles) */}
      {c.actionRequise && (
        <div role="alert" className="rounded-xl bg-amber-50 border border-amber-300 p-4 space-y-3">
          <div>
            <p className="text-sm font-bold text-amber-950">
              Un ou plusieurs articles ne sont plus disponibles à l’entrepôt
            </p>
            <p className="text-xs text-amber-900 mt-1">
              Choisissez si vous souhaitez recevoir les articles disponibles (avec remboursement des articles manquants) ou annuler complètement la commande.
              {c.delaiReponseJusqua && (
                <> Sans réponse avant le <strong>{formatDate(c.delaiReponseJusqua)}</strong>, la commande sera annulée automatiquement.</>
              )}
            </p>
          </div>

          {indisponibles.length > 0 && (
            <ul className="list-disc list-inside text-xs text-amber-950 font-medium">
              {indisponibles.map((l) => (
                <li key={l.produitId}>{l.quantite} × {l.nom} ({formatPrix(l.sousTotal)})</li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={enResolution}
              onClick={() => onResoudre('partielle')}
              className="btn-primary text-xs"
            >
              {enResolution ? 'Traitement…' : 'Accepter l’expédition partielle'}
            </button>
            <button
              type="button"
              disabled={enResolution}
              onClick={() => onResoudre('annulation')}
              className="btn-danger text-xs"
            >
              Annuler complètement la commande
            </button>
          </div>
        </div>
      )}

      {/* Résolution déjà choisie */}
      {!c.actionRequise && c.resolution && (
        <p className="text-xs font-medium text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
          Résolution appliquée :{' '}
          <strong>{c.resolution === 'Partielle' ? 'Expédition partielle acceptée' : 'Annulation complète'}</strong>.
        </p>
      )}

      {/* Remboursement */}
      {c.remboursement && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span className="font-bold text-slate-800">Remboursement : {formatPrix(c.remboursement.montant)}</span>
            {c.remboursement.motif && <p className="text-slate-600 mt-0.5">{c.remboursement.motif}</p>}
          </div>
          <span
            className={`font-semibold px-2.5 py-0.5 rounded-full ${
              c.remboursement.statut === 'Effectue'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {c.remboursement.statut === 'Effectue' ? 'Remboursement effectué' : 'Remboursement en cours'}
          </span>
        </div>
      )}

      {/* Lignes de commande */}
      <ul className="divide-y divide-slate-100 text-sm">
        {c.lignes.map((l) => (
          <li key={l.produitId} className="py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={l.indisponible ? 'line-through text-slate-400' : 'text-slate-800'}>
                {l.quantite} × {l.nom}
              </span>
              {l.indisponible && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                  Indisponible
                </span>
              )}
              {l.rembourse && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                  Remboursé
                </span>
              )}
            </div>
            <span className={`font-semibold ${l.indisponible ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
              {formatPrix(l.sousTotal)}
            </span>
          </li>
        ))}
      </ul>

      {/* Adresse */}
      <p className="text-xs text-slate-500 pt-1">
        Livraison : {c.adresse.rue}, {c.adresse.ville} {c.adresse.codePostal}, {c.adresse.pays}
      </p>
    </article>
  );
}

export default function CommandesView() {
  const client = useAuthViewModel((s) => s.client);
  const ouvrirModale = useAuthViewModel((s) => s.ouvrirModale);
  const encours = useCommandesViewModel((s) => s.encours);
  const historique = useCommandesViewModel((s) => s.historique);
  const onglet = useCommandesViewModel((s) => s.onglet);
  const chargement = useCommandesViewModel((s) => s.chargement);
  const erreur = useCommandesViewModel((s) => s.erreur);
  const resolutionEnCours = useCommandesViewModel((s) => s.resolutionEnCours);
  const changerOnglet = useCommandesViewModel((s) => s.changerOnglet);
  const charger = useCommandesViewModel((s) => s.charger);
  const resoudre = useCommandesViewModel((s) => s.resoudre);
  const demarrerActualisation = useCommandesViewModel((s) => s.demarrerActualisation);

  useEffect(() => {
    if (!client) return;
    return demarrerActualisation();
  }, [client, demarrerActualisation]);

  if (!client) {
    return (
      <div className="max-w-xl mx-auto w-full px-4 sm:px-6 py-12">
        <div className="card p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Mes commandes</h1>
          <p className="text-sm text-slate-600">
            Connectez-vous pour consulter vos commandes en cours et votre historique d’achats.
          </p>
          <button type="button" onClick={() => ouvrirModale('connexion', '/commandes')} className="btn-primary">
            Se connecter
          </button>
        </div>
      </div>
    );
  }

  const liste = onglet === 'encours' ? encours : historique;
  const alerteEncours = encours.some((c) => c.actionRequise);

  return (
    <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Mes commandes</h1>
          <p className="text-xs text-slate-500 mt-0.5">Actualisation automatique toutes les 5 secondes.</p>
        </div>
        <button type="button" onClick={() => void charger()} className="btn-secondary text-xs">
          Actualiser maintenant
        </button>
      </div>

      {/* Onglets */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => changerOnglet('encours')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
            onglet === 'encours'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Commandes en cours ({encours.length})</span>
          {alerteEncours && <span className="w-2 h-2 rounded-full bg-amber-500" title="Action requise" />}
        </button>
        <button
          type="button"
          onClick={() => changerOnglet('historique')}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            onglet === 'historique'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Historique ({historique.length})
        </button>
      </div>

      {erreur && <ErrorBanner>{erreur}</ErrorBanner>}

      {chargement && !liste.length ? (
        <Spinner texte="Chargement des commandes…" />
      ) : liste.length === 0 ? (
        <div className="card p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-700">
            {onglet === 'encours'
              ? 'Vous n’avez aucune commande en cours.'
              : 'Votre historique de commandes est vide.'}
          </p>
          <Link to="/" className="btn-primary inline-block">Découvrir le catalogue</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {liste.map((c) => (
            <CarteCommande
              key={c.numero}
              commande={c}
              enResolution={resolutionEnCours === c.numero}
              onResoudre={(choix) => void resoudre(c.numero, choix)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// VIEW — Simulateur de partenaires (/simulateur) : sélection commande, déclenchement événements, journal & courriels
import { useEffect, useState } from 'react';
import {
  ACTIONS_PARTENAIRES,
  useSimulateurViewModel,
  type ActionPartenaire,
} from '../viewmodels/useSimulateurViewModel';
import { formatDate, formatPrix, LIBELLES_STATUT } from '../utils/format';
import { ErrorBanner, Spinner } from '../components/Forms';

const GROUPES: ActionPartenaire['groupe'][] = ['Entrepôt', 'Transporteur', 'Paiement', 'Système'];

export default function SimulateurView() {
  const vm = useSimulateurViewModel();
  const [ongletBas, setOngletBas] = useState<'messages' | 'courriels'>('messages');

  useEffect(() => {
    void vm.actualiser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const commandeActive = vm.commandes.find((c) => c.numero === vm.numeroChoisi);

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Simulateur de partenaires</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Déclenchez des événements d’entrepôt, de transporteur, de paiement ou d’expiration (démonstration TP3).
          </p>
        </div>
        <button type="button" onClick={() => void vm.actualiser()} disabled={vm.chargement} className="btn-secondary text-xs">
          {vm.chargement ? 'Actualisation…' : 'Actualiser'}
        </button>
      </div>

      {vm.erreur && <ErrorBanner>{vm.erreur}</ErrorBanner>}

      {/* Sélection de la commande */}
      <section className="card p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label htmlFor="select-commande" className="text-sm font-bold text-slate-800">
            Commande ciblée
          </label>
          {vm.commandes.length > 0 && (
            <select
              id="select-commande"
              value={vm.numeroChoisi}
              onChange={(e) => vm.choisirCommande(e.target.value)}
              className="input sm:max-w-md"
            >
              {vm.commandes.map((c) => (
                <option key={c.numero} value={c.numero}>
                  {c.numero} — {LIBELLES_STATUT[c.statut] ?? c.statut} — {c.client} ({formatPrix(c.total)})
                  {c.actionRequise ? ' [Action requise]' : ''}
                </option>
              ))}
            </select>
          )}
        </div>

        {vm.chargement && !vm.commandes.length ? (
          <Spinner texte="Chargement des commandes…" />
        ) : vm.commandes.length === 0 ? (
          <p className="text-sm text-slate-500">
            Aucune commande trouvée. Passez d’abord une commande dans la boutique pour la simuler ici.
          </p>
        ) : commandeActive ? (
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-200">
            <span><strong>Numéro :</strong> {commandeActive.numero}</span>
            <span><strong>Statut :</strong> {LIBELLES_STATUT[commandeActive.statut] ?? commandeActive.statut}</span>
            <span><strong>Client :</strong> {commandeActive.client}</span>
            <span><strong>Total :</strong> {formatPrix(commandeActive.total)}</span>
            {commandeActive.numeroSuivi && <span><strong>Suivi :</strong> {commandeActive.numeroSuivi}</span>}
            {commandeActive.actionRequise && (
              <span className="font-bold text-amber-700">⚠ Action client requise</span>
            )}
          </div>
        ) : null}
      </section>

      {/* Paramètres optionnels & boutons d'événements par groupe */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {GROUPES.map((groupe) => {
          const actions = ACTIONS_PARTENAIRES.filter((a) => a.groupe === groupe);
          return (
            <section key={groupe} className="card p-5 space-y-4">
              <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">{groupe}</h2>

              {/* Paramètres spécifiques au groupe */}
              {groupe === 'Entrepôt' && (
                <div>
                  <label className="label" htmlFor="sim-produit-ids">
                    IDs produits indisponibles (séparés par des virgules)
                  </label>
                  <input
                    id="sim-produit-ids"
                    type="text"
                    value={vm.parametres.produitIds}
                    onChange={(e) => vm.modifierParametres({ produitIds: e.target.value })}
                    placeholder="ex. 1, 3"
                    className="input text-xs"
                  />
                </div>
              )}

              {groupe === 'Transporteur' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="label" htmlFor="sim-transporteur">Transporteur (optionnel)</label>
                    <input
                      id="sim-transporteur"
                      type="text"
                      value={vm.parametres.transporteur}
                      onChange={(e) => vm.modifierParametres({ transporteur: e.target.value })}
                      placeholder="ex. Postes Canada"
                      className="input text-xs"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="sim-date-prevue">Date de livraison prévue</label>
                    <input
                      id="sim-date-prevue"
                      type="date"
                      value={vm.parametres.dateLivraisonPrevue}
                      onChange={(e) => vm.modifierParametres({ dateLivraisonPrevue: e.target.value })}
                      className="input text-xs"
                    />
                  </div>
                  <label className="sm:col-span-2 flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={vm.parametres.accepte}
                      onChange={(e) => vm.modifierParametres({ accepte: e.target.checked })}
                    />
                    Prise en charge acceptée (décocher pour simuler un refus)
                  </label>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {actions.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    disabled={!vm.numeroChoisi || vm.envoiEnCours !== null}
                    onClick={() => void vm.envoyer(action)}
                    className={groupe === 'Système' ? 'btn-danger text-xs' : 'btn-primary text-xs'}
                  >
                    {vm.envoiEnCours === action.id ? 'Envoi…' : action.libelle}
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Journal des messages et Courriels simulés */}
      <section className="card p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setOngletBas('messages')}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
              ongletBas === 'messages'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Journal des messages ({vm.messages.length})
          </button>
          <button
            type="button"
            onClick={() => setOngletBas('courriels')}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
              ongletBas === 'courriels'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Courriels simulés ({vm.courriels.length})
          </button>
        </div>

        {ongletBas === 'messages' ? (
          vm.messages.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">Aucun message enregistré pour cette commande.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {vm.messages.map((m, idx) => (
                <pre
                  key={idx}
                  className="text-xs font-mono bg-slate-900 text-slate-100 rounded-xl p-3 overflow-x-auto"
                >
                  {JSON.stringify(m, null, 2)}
                </pre>
              ))}
            </div>
          )
        ) : vm.courriels.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">Aucun courriel simulé pour le moment.</p>
        ) : (
          <div className="space-y-3 max-h-[28rem] overflow-y-auto">
            {vm.courriels.map((mail) => (
              <article key={mail.fichier} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-900">{mail.sujet}</span>
                  <span className="text-slate-500">{formatDate(mail.date)}</span>
                </div>
                <p className="text-xs text-slate-600">
                  <strong>À :</strong> {mail.destinataire} · <span className="text-slate-400">{mail.fichier}</span>
                </p>
                <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-3 leading-relaxed">
                  {mail.corps}
                </pre>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

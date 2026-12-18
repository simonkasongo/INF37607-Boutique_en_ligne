// VIEW — Checkout en 2 étapes : adresse & livraison -> récapitulatif & paiement
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthViewModel } from '../viewmodels/useAuthViewModel';
import { OPTIONS_LIVRAISON, useCheckoutViewModel } from '../viewmodels/useCheckoutViewModel';
import { usePanierViewModel } from '../viewmodels/usePanierViewModel';
import { formatPrix } from '../utils/format';
import { AdresseFields, ErrorBanner, Field } from '../components/Forms';
import Totaux from '../components/Totaux';

export default function CheckoutView() {
  const navigate = useNavigate();
  const client = useAuthViewModel((s) => s.client);
  const ouvrirModale = useAuthViewModel((s) => s.ouvrirModale);
  const panier = usePanierViewModel((s) => s.panier);
  const vm = useCheckoutViewModel();
  const [etape, setEtape] = useState<1 | 2>(1);

  useEffect(() => {
    if (client) {
      vm.initialiser();
      setEtape(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client?.id]);

  if (!client) {
    return (
      <div className="max-w-xl mx-auto w-full px-4 sm:px-6 py-12">
        <div className="card p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Connexion requise</h1>
          <p className="text-sm text-slate-600">
            Connectez-vous ou créez un compte pour finaliser votre commande.
          </p>
          <button type="button" onClick={() => ouvrirModale('connexion', '/checkout')} className="btn-primary">
            Se connecter
          </button>
        </div>
      </div>
    );
  }

  if (panier.lignes.length === 0) {
    return (
      <div className="max-w-xl mx-auto w-full px-4 sm:px-6 py-12">
        <div className="card p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Votre panier est vide</h1>
          <p className="text-sm text-slate-600">Ajoutez des articles avant de passer une commande.</p>
          <Link to="/" className="btn-primary inline-block">Retour au catalogue</Link>
        </div>
      </div>
    );
  }

  const soumettreEtape1 = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await vm.validerEtape1();
    if (ok) {
      setEtape(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const soumettrePaiement = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await vm.payer();
    if (ok) navigate('/confirmation');
  };

  return (
    <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-6">Finaliser la commande</h1>

      {/* Indicateur d'étapes */}
      <ol className="flex items-center gap-3 mb-8 text-sm">
        <li className={`flex items-center gap-2 font-semibold ${etape === 1 ? 'text-blue-700' : 'text-emerald-700'}`}>
          <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${etape === 1 ? 'bg-blue-600 text-white' : 'bg-emerald-600 text-white'}`}>
            {etape > 1 ? '✓' : '1'}
          </span>
          Adresse et livraison
        </li>
        <span className="h-px flex-1 bg-slate-200" />
        <li className={`flex items-center gap-2 font-semibold ${etape === 2 ? 'text-blue-700' : 'text-slate-400'}`}>
          <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${etape === 2 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
            2
          </span>
          Récapitulatif et paiement
        </li>
      </ol>

      {/* Alerte 409 stock insuffisant */}
      {vm.articlesACorriger.length > 0 && (
        <div role="alert" className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2">
          <p className="text-sm font-bold text-amber-900">
            Stock insuffisant pour certains articles
          </p>
          {vm.erreur && <p className="text-sm text-amber-800">{vm.erreur}</p>}
          <ul className="list-disc list-inside text-sm text-amber-900 space-y-1">
            {vm.articlesACorriger.map((a) => (
              <li key={a.produitId}>
                <strong>{a.nom}</strong> — demandé : {a.quantiteDemandee}, disponible : {a.quantiteDisponible}
              </li>
            ))}
          </ul>
          <div className="pt-1">
            <Link to="/panier" className="btn-secondary inline-block text-xs">
              Corriger mon panier
            </Link>
          </div>
        </div>
      )}

      {/* ÉTAPE 1 : Adresse & livraison */}
      {etape === 1 && (
        <form onSubmit={soumettreEtape1} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start" noValidate>
          <div className="lg:col-span-2 space-y-6">
            {vm.erreur && vm.articlesACorriger.length === 0 && <ErrorBanner>{vm.erreur}</ErrorBanner>}

            {/* Adresse de livraison */}
            <section className="card p-5 space-y-4">
              <h2 className="text-lg font-bold text-slate-900">1. Adresse de livraison</h2>

              {client.adresses.length > 0 && (
                <div className="space-y-2.5">
                  {client.adresses.map((adr) => {
                    const cochee = !vm.nouvelleAdresseActive && vm.adresseId === adr.id;
                    return (
                      <label
                        key={adr.id}
                        className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                          cochee ? 'border-blue-600 bg-blue-50/50' : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="adresse"
                          checked={cochee}
                          onChange={() => vm.choisirAdresse(adr.id)}
                          className="mt-1"
                        />
                        <div className="text-sm">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900">{adr.libelle || 'Adresse enregistrée'}</span>
                            {adr.estPrincipale && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                                Principale
                              </span>
                            )}
                          </div>
                          <p className="text-slate-600">{adr.rue}, {adr.ville} {adr.codePostal}, {adr.pays}</p>
                        </div>
                      </label>
                    );
                  })}

                  <label
                    className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      vm.nouvelleAdresseActive ? 'border-blue-600 bg-blue-50/50' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="adresse"
                      checked={vm.nouvelleAdresseActive}
                      onChange={() => vm.activerNouvelleAdresse(true)}
                    />
                    <span className="text-sm font-semibold text-slate-900">Saisir une nouvelle adresse</span>
                  </label>
                </div>
              )}

              {vm.nouvelleAdresseActive && (
                <div className="pt-2 space-y-3 border-t border-slate-100">
                  <AdresseFields
                    valeur={vm.nouvelleAdresse}
                    erreurs={vm.erreursAdresse}
                    onChange={vm.modifierNouvelleAdresse}
                  />
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={vm.enregistrerAdresse}
                      onChange={(e) => vm.definirEnregistrer(e.target.checked)}
                    />
                    Enregistrer cette adresse dans mon carnet d’adresses
                  </label>
                </div>
              )}
            </section>

            {/* Mode de livraison */}
            <section className="card p-5 space-y-3">
              <h2 className="text-lg font-bold text-slate-900">2. Mode de livraison</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {OPTIONS_LIVRAISON.map((opt) => {
                  const coche = vm.modeLivraison === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                        coche ? 'border-blue-600 bg-blue-50/50' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="livraison"
                        checked={coche}
                        onChange={() => vm.choisirLivraison(opt.id)}
                        className="mt-1"
                      />
                      <div className="flex-1 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{opt.libelle}</span>
                          <span className="font-bold text-slate-900">{formatPrix(opt.frais)}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{opt.delai}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Aperçu panier */}
          <aside className="card p-5 space-y-4 sticky top-32">
            <h2 className="text-lg font-bold text-slate-900">Votre commande</h2>
            <ul className="divide-y divide-slate-100 text-sm max-h-60 overflow-y-auto">
              {panier.lignes.map((l) => (
                <li key={l.produitId} className="py-2 flex justify-between gap-2">
                  <span className="text-slate-700 truncate">{l.quantite} × {l.nom}</span>
                  <span className="font-semibold shrink-0">{formatPrix(l.sousTotal)}</span>
                </li>
              ))}
            </ul>
            <Totaux
              sousTotal={panier.sousTotal}
              tps={panier.tps}
              tvq={panier.tvq}
              fraisLivraison={OPTIONS_LIVRAISON.find((o) => o.id === vm.modeLivraison)?.frais}
              libelleLivraison={OPTIONS_LIVRAISON.find((o) => o.id === vm.modeLivraison)?.libelle}
              total={panier.totalAvantLivraison + (OPTIONS_LIVRAISON.find((o) => o.id === vm.modeLivraison)?.frais ?? 0)}
              libelleTotal="Total estimé"
            />
            <button type="submit" disabled={vm.chargement} className="btn-primary w-full py-2.5">
              {vm.chargement ? 'Validation en cours…' : 'Continuer vers le paiement'}
            </button>
            <Link to="/panier" className="block text-center text-xs text-slate-500 hover:underline">
              ← Retour au panier
            </Link>
          </aside>
        </form>
      )}

      {/* ÉTAPE 2 : Récapitulatif & paiement */}
      {etape === 2 && vm.recapitulatif && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Formulaire de paiement */}
          <form onSubmit={soumettrePaiement} className="lg:col-span-2 card p-5 sm:p-6 space-y-5" noValidate>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Paiement sécurisé</h2>
              <button
                type="button"
                disabled={vm.paiementEnCours}
                onClick={() => setEtape(1)}
                className="text-xs text-blue-600 hover:underline font-medium"
              >
                ← Modifier l’adresse ou la livraison
              </button>
            </div>

            {vm.erreurPaiement && <ErrorBanner>{vm.erreurPaiement}</ErrorBanner>}

            {/* Type de carte */}
            <div>
              <span className="label">Type de carte</span>
              <div className="grid grid-cols-2 gap-3 mt-1">
                {(['credit', 'debit'] as const).map((t) => (
                  <label
                    key={t}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-sm font-medium cursor-pointer transition-colors ${
                      vm.carte.type === t ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="typeCarte"
                      checked={vm.carte.type === t}
                      onChange={() => vm.modifierCarte({ type: t })}
                      className="sr-only"
                    />
                    {t === 'credit' ? 'Carte de crédit' : 'Carte de débit'}
                  </label>
                ))}
              </div>
            </div>

            <Field
              label="Nom du titulaire"
              value={vm.carte.titulaire}
              erreur={vm.erreursCarte.titulaire}
              onChange={(e) => vm.modifierCarte({ titulaire: e.target.value })}
              placeholder="ex. Jeanne Tremblay"
              autoComplete="cc-name"
              disabled={vm.paiementEnCours}
            />

            <Field
              label="Numéro de carte"
              value={vm.carte.numero}
              erreur={vm.erreursCarte.numero}
              onChange={(e) => vm.modifierCarte({ numero: e.target.value })}
              placeholder="4242 4242 4242 4242"
              inputMode="numeric"
              autoComplete="cc-number"
              disabled={vm.paiementEnCours}
            />

            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Expiration (MM/AA)"
                value={vm.carte.expiration}
                erreur={vm.erreursCarte.expiration}
                onChange={(e) => vm.modifierCarte({ expiration: e.target.value })}
                placeholder="12/28"
                maxLength={5}
                autoComplete="cc-exp"
                disabled={vm.paiementEnCours}
              />
              <Field
                label="Code de sécurité (CVV)"
                value={vm.carte.cvv}
                erreur={vm.erreursCarte.cvv}
                onChange={(e) => vm.modifierCarte({ cvv: e.target.value })}
                placeholder="123"
                maxLength={4}
                inputMode="numeric"
                autoComplete="cc-csc"
                disabled={vm.paiementEnCours}
              />
            </div>

            <p className="text-xs text-slate-500 bg-slate-50 rounded-lg p-3 border border-slate-200">
              <strong>Cartes de test :</strong> <code>4242 4242 4242 4242</code> (paiement accepté) ·{' '}
              <code>4000 0000 0000 0002</code> (paiement refusé).
            </p>

            <button
              type="submit"
              disabled={vm.paiementEnCours}
              className="btn-primary w-full py-3 flex items-center justify-center gap-2"
            >
              {vm.paiementEnCours ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Transmission du paiement en cours…
                </>
              ) : (
                `Payer ${formatPrix(vm.recapitulatif.total)}`
              )}
            </button>
          </form>

          {/* Récapitulatif détaillé */}
          <aside className="card p-5 space-y-4 sticky top-32">
            <h2 className="text-lg font-bold text-slate-900">Récapitulatif</h2>

            <div className="text-xs text-slate-600 space-y-1 bg-slate-50 rounded-xl p-3">
              <p className="font-semibold text-slate-800">Livraison</p>
              <p>{vm.recapitulatif.libelleLivraison} ({vm.recapitulatif.delaiLivraison})</p>
              <p>
                {vm.recapitulatif.adresse.rue}, {vm.recapitulatif.adresse.ville}{' '}
                {vm.recapitulatif.adresse.codePostal}, {vm.recapitulatif.adresse.pays}
              </p>
            </div>

            <ul className="divide-y divide-slate-100 text-sm max-h-56 overflow-y-auto">
              {vm.recapitulatif.lignes.map((l) => (
                <li key={l.produitId} className="py-2 flex justify-between gap-2">
                  <span className="text-slate-700 truncate">{l.quantite} × {l.nom}</span>
                  <span className="font-semibold shrink-0">{formatPrix(l.sousTotal)}</span>
                </li>
              ))}
            </ul>

            <Totaux
              sousTotal={vm.recapitulatif.sousTotal}
              tps={vm.recapitulatif.tps}
              tvq={vm.recapitulatif.tvq}
              fraisLivraison={vm.recapitulatif.fraisLivraison}
              libelleLivraison={vm.recapitulatif.libelleLivraison}
              total={vm.recapitulatif.total}
              libelleTotal="Total à payer"
            />
          </aside>
        </div>
      )}
    </div>
  );
}

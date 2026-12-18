// VIEW — Confirmation de commande : numéro, montant payé, livraison, aperçu du courriel
import { Link } from 'react-router-dom';
import { useCheckoutViewModel } from '../viewmodels/useCheckoutViewModel';
import { formatDate, formatPrix } from '../utils/format';
import Totaux from '../components/Totaux';

export default function ConfirmationView() {
  const commande = useCheckoutViewModel((s) => s.commandeConfirmee);

  if (!commande) {
    return (
      <div className="max-w-xl mx-auto w-full px-4 sm:px-6 py-12">
        <div className="card p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Aucune commande récente</h1>
          <p className="text-sm text-slate-600">
            Consultez vos commandes en cours ou parcourez notre catalogue.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link to="/commandes" className="btn-primary">Mes commandes</Link>
            <Link to="/" className="btn-secondary">Catalogue</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
      {/* Bandeau de succès */}
      <div className="card p-6 sm:p-8 border-emerald-200 bg-emerald-50/60">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xl font-bold shrink-0">
            ✓
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-emerald-950">Commande confirmée !</h1>
            <p className="text-sm text-emerald-800 mt-1">
              Merci pour votre achat. Votre paiement a été accepté et votre commande a été transmise à notre entrepôt.
            </p>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-emerald-950">
              <span><strong>Numéro :</strong> {commande.numero}</span>
              <span><strong>Date :</strong> {formatDate(commande.date)}</span>
              <span><strong>Montant payé :</strong> {formatPrix(commande.total)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Détails de la commande */}
      <div className="card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="bg-slate-50 rounded-xl p-4">
            <h2 className="font-bold text-slate-800 mb-1">Adresse de livraison</h2>
            <p className="text-slate-600">{commande.adresse.rue}</p>
            <p className="text-slate-600">{commande.adresse.ville}, {commande.adresse.codePostal}</p>
            <p className="text-slate-600">{commande.adresse.pays}</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-4">
            <h2 className="font-bold text-slate-800 mb-1">Mode de livraison</h2>
            <p className="text-slate-700 font-medium">{commande.libelleLivraison}</p>
            <p className="text-slate-500 text-xs mt-0.5">{commande.delaiLivraison}</p>
          </div>
        </div>

        <div>
          <h2 className="font-bold text-slate-800 mb-2 text-sm">Articles commandés</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {commande.lignes.map((l) => (
              <li key={l.produitId} className="py-2.5 flex justify-between gap-3">
                <span className="text-slate-700">
                  {l.quantite} × {l.nom}{' '}
                  <span className="text-xs text-slate-400">({formatPrix(l.prixUnitaire)} / u)</span>
                </span>
                <span className="font-semibold text-slate-900">{formatPrix(l.sousTotal)}</span>
              </li>
            ))}
          </ul>
        </div>

        <Totaux
          sousTotal={commande.sousTotal}
          tps={commande.tps}
          tvq={commande.tvq}
          fraisLivraison={commande.fraisLivraison}
          libelleLivraison={commande.libelleLivraison}
          total={commande.total}
          libelleTotal="Total payé"
        />
      </div>

      {/* Aperçu du courriel de confirmation */}
      {commande.courrielConfirmation && (
        <div className="card p-6 space-y-2">
          <h2 className="text-sm font-bold text-slate-800">Aperçu du courriel de confirmation</h2>
          <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-4 leading-relaxed">
            {commande.courrielConfirmation}
          </pre>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link to="/commandes" className="btn-primary">Suivre mes commandes</Link>
        <Link to="/" className="btn-secondary">Retour au catalogue</Link>
      </div>
    </div>
  );
}

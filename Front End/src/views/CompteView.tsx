// VIEW — Mon compte : consulter/modifier le profil, carnet d'adresses (ajout, modif, suppression), déconnexion
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AdresseSaisieAvecPrincipale } from '../models';
import { useAuthViewModel } from '../viewmodels/useAuthViewModel';
import { useCompteViewModel } from '../viewmodels/useCompteViewModel';
import { AdresseFields, ErrorBanner, Field } from '../components/Forms';
import Modal from '../components/Modal';

const adresseVide: AdresseSaisieAvecPrincipale = {
  libelle: '',
  rue: '',
  ville: '',
  codePostal: '',
  pays: 'Canada',
  estPrincipale: false,
};

export default function CompteView() {
  const navigate = useNavigate();
  const client = useAuthViewModel((s) => s.client);
  const ouvrirModale = useAuthViewModel((s) => s.ouvrirModale);
  const deconnexion = useAuthViewModel((s) => s.deconnexion);
  const vm = useCompteViewModel();

  const [nom, setNom] = useState('');
  const [courriel, setCourriel] = useState('');
  const [telephone, setTelephone] = useState('');
  const [motDePasse, setMotDePasse] = useState('');

  const [formAdresse, setFormAdresse] = useState<AdresseSaisieAvecPrincipale>(adresseVide);

  useEffect(() => {
    if (client) {
      setNom(client.nom);
      setCourriel(client.courriel);
      setTelephone(client.telephone);
      setMotDePasse('');
    }
  }, [client]);

  useEffect(() => {
    if (vm.adresseEnEdition === 'nouvelle') {
      setFormAdresse(adresseVide);
    } else if (vm.adresseEnEdition) {
      setFormAdresse({
        libelle: vm.adresseEnEdition.libelle,
        rue: vm.adresseEnEdition.rue,
        ville: vm.adresseEnEdition.ville,
        codePostal: vm.adresseEnEdition.codePostal,
        pays: vm.adresseEnEdition.pays,
        estPrincipale: vm.adresseEnEdition.estPrincipale,
      });
    }
  }, [vm.adresseEnEdition]);

  if (!client) {
    return (
      <div className="max-w-xl mx-auto w-full px-4 sm:px-6 py-12">
        <div className="card p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Mon compte</h1>
          <p className="text-sm text-slate-600">
            Connectez-vous pour gérer votre profil et votre carnet d’adresses.
          </p>
          <button type="button" onClick={() => ouvrirModale('connexion', '/compte')} className="btn-primary">
            Se connecter
          </button>
        </div>
      </div>
    );
  }

  const soumettreProfil = async (e: React.FormEvent) => {
    e.preventDefault();
    await vm.enregistrerProfil({ nom, courriel, telephone, motDePasse: motDePasse || undefined });
    setMotDePasse('');
  };

  const soumettreAdresse = async (e: React.FormEvent) => {
    e.preventDefault();
    await vm.enregistrerAdresse(formAdresse);
  };

  return (
    <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-slate-900">Mon compte</h1>
        <button
          type="button"
          onClick={() => {
            deconnexion();
            navigate('/');
          }}
          className="btn-secondary text-xs"
        >
          Se déconnecter
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Profil */}
        <section className="card p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Informations personnelles</h2>
          <form onSubmit={soumettreProfil} className="space-y-3" noValidate>
            {vm.erreurProfil && <ErrorBanner>{vm.erreurProfil}</ErrorBanner>}
            <Field
              label="Nom complet"
              value={nom}
              erreur={vm.erreursProfil.nom}
              onChange={(e) => setNom(e.target.value)}
            />
            <Field
              label="Courriel"
              type="email"
              value={courriel}
              erreur={vm.erreursProfil.courriel}
              onChange={(e) => setCourriel(e.target.value)}
            />
            <Field
              label="Téléphone"
              type="tel"
              value={telephone}
              erreur={vm.erreursProfil.telephone}
              onChange={(e) => setTelephone(e.target.value)}
            />
            <Field
              label="Nouveau mot de passe (optionnel)"
              type="password"
              value={motDePasse}
              erreur={vm.erreursProfil.motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              placeholder="Laisser vide pour ne pas changer"
              autoComplete="new-password"
            />
            <button type="submit" disabled={vm.enregistrementProfil} className="btn-primary w-full">
              {vm.enregistrementProfil ? 'Enregistrement…' : 'Enregistrer les modifications'}
            </button>
          </form>
        </section>

        {/* Carnet d'adresses */}
        <section className="card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">Carnet d’adresses</h2>
            <button
              type="button"
              onClick={() => vm.editerAdresse('nouvelle')}
              className="btn-primary text-xs"
            >
              + Ajouter une adresse
            </button>
          </div>

          {client.adresses.length === 0 ? (
            <p className="text-sm text-slate-500">Aucune adresse enregistrée pour le moment.</p>
          ) : (
            <div className="space-y-3">
              {client.adresses.map((adr) => (
                <div key={adr.id} className="rounded-xl border border-slate-200 p-4 flex items-start justify-between gap-3">
                  <div className="text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{adr.libelle || 'Adresse'}</span>
                      {adr.estPrincipale && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                          Principale
                        </span>
                      )}
                    </div>
                    <p className="text-slate-600 mt-0.5">{adr.rue}</p>
                    <p className="text-slate-600">{adr.ville}, {adr.codePostal}</p>
                    <p className="text-slate-500 text-xs">{adr.pays}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => vm.editerAdresse(adr)}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => vm.demanderSuppression(adr)}
                      className="text-xs font-medium text-red-600 hover:underline"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Modale ajout / modification d'adresse */}
      {vm.adresseEnEdition !== null && (
        <Modal
          onClose={() => vm.editerAdresse(null)}
          titre={vm.adresseEnEdition === 'nouvelle' ? 'Nouvelle adresse' : 'Modifier l’adresse'}
        >
          <h2 className="text-lg font-bold mb-4">
            {vm.adresseEnEdition === 'nouvelle' ? 'Ajouter une adresse' : 'Modifier l’adresse'}
          </h2>
          <form onSubmit={soumettreAdresse} className="space-y-4" noValidate>
            {vm.erreurAdresse && <ErrorBanner>{vm.erreurAdresse}</ErrorBanner>}
            <AdresseFields
              valeur={formAdresse}
              erreurs={vm.erreursAdresse}
              onChange={(patch) => setFormAdresse({ ...formAdresse, ...patch })}
            />
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(formAdresse.estPrincipale)}
                onChange={(e) => setFormAdresse({ ...formAdresse, estPrincipale: e.target.checked })}
              />
              Définir comme adresse principale
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => vm.editerAdresse(null)} className="btn-secondary">
                Annuler
              </button>
              <button type="submit" className="btn-primary">
                Enregistrer
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modale de confirmation de suppression */}
      {vm.adresseASupprimer && (
        <Modal onClose={() => vm.demanderSuppression(null)} titre="Confirmer la suppression">
          <h2 className="text-lg font-bold text-slate-900 mb-2">Supprimer cette adresse ?</h2>
          <p className="text-sm text-slate-600 mb-4">
            Voulez-vous vraiment supprimer l’adresse{' '}
            <strong>{vm.adresseASupprimer.libelle || vm.adresseASupprimer.rue}</strong> (
            {vm.adresseASupprimer.rue}, {vm.adresseASupprimer.ville}) ?
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => vm.demanderSuppression(null)} className="btn-secondary">
              Annuler
            </button>
            <button type="button" onClick={() => void vm.confirmerSuppression()} className="btn-danger">
              Supprimer
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// VIEW (composant) — modales de connexion / inscription
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AdresseSaisie } from '../models';
import { useAuthViewModel } from '../viewmodels/useAuthViewModel';
import { AdresseFields, ErrorBanner, Field } from './Forms';
import Modal from './Modal';

export default function AuthModal() {
  const navigate = useNavigate();
  const vm = useAuthViewModel();
  const [courriel, setCourriel] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [adresse, setAdresse] = useState<AdresseSaisie>({ libelle: 'Domicile', rue: '', ville: '', codePostal: '', pays: 'Canada' });

  if (!vm.modale) return null;
  const inscription = vm.modale === 'inscription';

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault();
    const redirection = vm.redirection;
    const ok = inscription
      ? await vm.inscription({ nom, courriel, motDePasse, telephone, adresse })
      : await vm.connexion(courriel, motDePasse);
    if (ok && redirection) navigate(redirection);
  };

  return (
    <Modal onClose={vm.fermerModale} titre={inscription ? 'Créer un compte' : 'Connexion'}>
      <h2 className="text-xl font-bold mb-1">{inscription ? 'Créer un compte' : 'Connexion'}</h2>
      <p className="text-sm text-slate-500 mb-4">{inscription ? 'Rejoignez Kipepeo pour commander et suivre vos achats.' : 'Connectez-vous pour accéder à votre panier et à vos commandes.'}</p>
      <form onSubmit={soumettre} className="space-y-3" noValidate>
        {vm.erreur && <ErrorBanner>{vm.erreur}</ErrorBanner>}
        {inscription && <Field label="Nom complet" value={nom} onChange={(e) => setNom(e.target.value)} erreur={vm.erreursChamps.nom} autoComplete="name" />}
        <Field label="Courriel" type="email" value={courriel} onChange={(e) => setCourriel(e.target.value)} erreur={vm.erreursChamps.courriel} autoComplete="email" />
        {inscription && <Field label="Téléphone" type="tel" value={telephone} onChange={(e) => setTelephone(e.target.value)} erreur={vm.erreursChamps.telephone} autoComplete="tel" />}
        <Field label="Mot de passe" type="password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} erreur={vm.erreursChamps.motDePasse} autoComplete={inscription ? 'new-password' : 'current-password'} />
        {inscription && (
          <fieldset className="border-t border-slate-200 pt-3">
            <legend className="text-sm font-semibold text-slate-700 mb-2">Adresse principale</legend>
            <AdresseFields valeur={adresse} erreurs={vm.erreursChamps} onChange={(p) => setAdresse({ ...adresse, ...p })} />
          </fieldset>
        )}
        <button type="submit" disabled={vm.chargement} className="btn-primary w-full">
          {vm.chargement ? 'Veuillez patienter…' : inscription ? 'Créer mon compte' : 'Se connecter'}
        </button>
      </form>
      <p className="text-sm text-slate-600 mt-4 text-center">
        {inscription ? 'Déjà un compte ?' : 'Pas encore de compte ?'}{' '}
        <button type="button" className="text-blue-600 font-semibold hover:underline" onClick={() => vm.ouvrirModale(inscription ? 'connexion' : 'inscription', vm.redirection)}>
          {inscription ? 'Se connecter' : 'Créer un compte'}
        </button>
      </p>
    </Modal>
  );
}

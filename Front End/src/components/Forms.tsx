// VIEW (composants) — petits éléments de formulaire/affichage réutilisables
import type { InputHTMLAttributes, ReactNode } from 'react';
import type { AdresseSaisie } from '../models';
import type { ErreursChamps } from '../viewmodels/validation';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> { label: string; erreur?: string; }
export function Field({ label, erreur, ...rest }: FieldProps) {
  return (
    <div>
      <label className="label">{label}</label>
      <input {...rest} className={`input ${erreur ? 'border-red-400 focus:ring-red-400' : ''}`} />
      {erreur && <p className="text-xs text-red-600 mt-1">{erreur}</p>}
    </div>
  );
}

export function ErrorBanner({ children }: { children: ReactNode }) {
  return <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">{children}</div>;
}

export function Spinner({ texte = 'Chargement…' }: { texte?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-slate-500 text-sm">
      <span className="w-4 h-4 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
      {texte}
    </div>
  );
}

interface AdresseFormProps {
  valeur: AdresseSaisie;
  erreurs: ErreursChamps;
  onChange: (patch: Partial<AdresseSaisie>) => void;
  avecLibelle?: boolean;
}
export function AdresseFields({ valeur, erreurs, onChange, avecLibelle = true }: AdresseFormProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {avecLibelle && (
        <div className="sm:col-span-2">
          <Field label="Libellé (ex. Maison, Bureau)" value={valeur.libelle ?? ''} onChange={(e) => onChange({ libelle: e.target.value })} />
        </div>
      )}
      <div className="sm:col-span-2"><Field label="Rue" value={valeur.rue} erreur={erreurs.rue} onChange={(e) => onChange({ rue: e.target.value })} autoComplete="street-address" /></div>
      <Field label="Ville" value={valeur.ville} erreur={erreurs.ville} onChange={(e) => onChange({ ville: e.target.value })} />
      <Field label="Code postal" value={valeur.codePostal} erreur={erreurs.codePostal} onChange={(e) => onChange({ codePostal: e.target.value })} />
      <Field label="Pays" value={valeur.pays} erreur={erreurs.pays} onChange={(e) => onChange({ pays: e.target.value })} />
    </div>
  );
}

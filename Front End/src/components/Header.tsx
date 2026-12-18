// VIEW (composant) — en-tête : logo, recherche, commandes, connexion, panier + barre de rayons
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuthViewModel } from '../viewmodels/useAuthViewModel';
import { useCatalogueViewModel } from '../viewmodels/useCatalogueViewModel';
import { useCommandesViewModel } from '../viewmodels/useCommandesViewModel';
import { usePanierViewModel } from '../viewmodels/usePanierViewModel';
import Logo from './Logo';
import CategoryBar from './CategoryBar';

export default function Header() {
  const navigate = useNavigate();
  const client = useAuthViewModel((s) => s.client);
  const ouvrirModale = useAuthViewModel((s) => s.ouvrirModale);
  const deconnexion = useAuthViewModel((s) => s.deconnexion);
  const rechercher = useCatalogueViewModel((s) => s.rechercher);
  const nbArticles = usePanierViewModel((s) => s.panier.lignes.reduce((n, l) => n + l.quantite, 0));
  const alerte = useCommandesViewModel((s) => s.encours.some((c) => c.actionRequise));
  const [terme, setTerme] = useState('');

  const lancer = (e: React.FormEvent) => {
    e.preventDefault();
    rechercher(terme);
    navigate('/');
  };
  const versCommandes = () => (client ? navigate('/commandes') : ouvrirModale('connexion', '/commandes'));
  const versCompte = () => (client ? navigate('/compte') : ouvrirModale('connexion', '/compte'));

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" onClick={() => { setTerme(''); useCatalogueViewModel.getState().reinitialiserFiltres(); }} className="flex items-center shrink-0 focus:outline-none group" aria-label="Kipepeo Accueil">
          <Logo />
        </Link>

        <form onSubmit={lancer} className="hidden md:flex flex-1 max-w-2xl">
          <div className="flex w-full rounded-xl border border-slate-300 bg-slate-50 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 overflow-hidden transition-all">
            <input type="search" value={terme} onChange={(e) => setTerme(e.target.value)} placeholder="Rechercher un produit sur Kipepeo..." className="flex-1 px-4 py-2 text-sm bg-transparent outline-none" />
            <button type="submit" className="px-4 bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition-colors" aria-label="Rechercher">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </button>
          </div>
        </form>

        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={versCommandes} className="hidden sm:flex px-3 py-2 rounded-lg text-sm font-medium transition-colors items-center gap-1.5 hover:bg-slate-100 text-slate-700">
            <span>Commandes</span>
            {alerte && <span className="w-2 h-2 rounded-full bg-amber-500" title="Une commande requiert votre attention" />}
          </button>

          {client ? (
            <div className="flex items-center gap-1">
              <button type="button" onClick={versCompte} className="px-3 py-2 rounded-lg text-sm font-medium border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center gap-2">
                <span className="hidden sm:inline max-w-[120px] truncate">{client.nom}</span>
                <span className="sm:hidden">Compte</span>
              </button>
              <button type="button" onClick={() => { deconnexion(); navigate('/'); }} className="px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100">Déconnexion</button>
            </div>
          ) : (
            <button type="button" onClick={() => ouvrirModale('connexion')} className="px-3 py-2 rounded-lg text-sm font-medium border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors flex items-center gap-2">
              <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
              <span className="hidden sm:inline">Connexion</span>
            </button>
          )}

          <Link to="/panier" className="relative px-3.5 py-2 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors flex items-center gap-2 shadow-sm">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
            <span className="hidden sm:inline">Panier</span>
            <span className="bg-white text-blue-700 text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center">{nbArticles}</span>
          </Link>
        </div>
      </div>

      <CategoryBar />

      <div className="md:hidden border-t border-slate-100 px-4 py-2 space-y-2 bg-slate-50">
        <form onSubmit={lancer}>
          <input type="search" value={terme} onChange={(e) => setTerme(e.target.value)} placeholder="Rechercher sur Kipepeo..." className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs outline-none focus:ring-2 focus:ring-blue-500" />
        </form>
        <div className="flex items-center justify-around">
          <NavLink to="/" className="px-3 py-1 rounded-lg text-xs font-medium">Catalogue</NavLink>
          <button type="button" onClick={versCommandes} className="px-3 py-1 rounded-lg text-xs font-medium">
            Commandes{alerte && <span className="ml-1 inline-block align-middle w-2 h-2 rounded-full bg-amber-500" />}
          </button>
          <button type="button" onClick={versCompte} className="px-3 py-1 rounded-lg text-xs font-medium">Mon compte</button>
        </div>
      </div>
    </header>
  );
}

// VIEW (composant) — pied de page (lien discret vers le simulateur de partenaires)
import { Link } from 'react-router-dom';
import { toast } from '../viewmodels/useToastViewModel';

const colonnes: { titre: string; liens: string[] }[] = [
  { titre: 'Pour mieux nous connaître', liens: ['À propos de Kipepeo', 'Carrières', 'Développement durable', 'Salle de presse'] },
  { titre: 'Gagnez de l’argent avec nous', liens: ['Vendre sur Kipepeo', 'Programme d’affiliation', 'Devenir fournisseur', 'Annoncer vos produits'] },
  { titre: 'Paiement et produits', liens: ['Moyens de paiement', 'Cartes-cadeaux'] },
  { titre: 'Besoin d’aide ?', liens: ['Tarifs et options de livraison', 'Retours et remboursements', 'Service à la clientèle'] },
];

export default function Footer() {
  const info = () => toast.info('Cette page d’information n’est pas disponible dans le prototype.');
  return (
    <footer className="mt-auto text-sm">
      <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="w-full py-3 bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold transition-colors">Retour en haut ↑</button>
      <div className="bg-slate-800 text-slate-300">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-2 md:grid-cols-4 gap-8">
          {colonnes.map((c) => (
            <div key={c.titre}>
              <h3 className="text-white font-bold mb-3">{c.titre}</h3>
              <ul className="space-y-2 text-[13px]">
                {c.liens.map((l) => <li key={l}><button type="button" onClick={info} className="hover:text-white hover:underline">{l}</button></li>)}
                {c.titre === 'Paiement et produits' && <li><Link to="/" className="hover:text-white hover:underline">Tous les rayons</Link></li>}
                {c.titre === 'Besoin d’aide ?' && (<>
                  <li><Link to="/compte" className="hover:text-white hover:underline">Votre compte</Link></li>
                  <li><Link to="/commandes" className="hover:text-white hover:underline">Vos commandes et suivi</Link></li>
                </>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-slate-700">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row items-center justify-between gap-5">
            <form onSubmit={(e) => { e.preventDefault(); toast.succes('Merci ! Vous êtes abonné à nos nouveautés.'); (e.target as HTMLFormElement).reset(); }} className="flex w-full max-w-md">
              <label htmlFor="newsletter-email" className="sr-only">Courriel</label>
              <input id="newsletter-email" type="email" required placeholder="Recevez nos nouveautés par courriel" className="flex-1 px-4 py-2 rounded-l-full bg-slate-700 border border-slate-600 text-white text-xs placeholder-slate-400 outline-none focus:ring-2 focus:ring-amber-400" />
              <button type="submit" className="px-4 py-2 rounded-r-full bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-bold">S’abonner</button>
            </form>
            <div className="flex flex-wrap items-center justify-center gap-2" aria-label="Moyens de paiement acceptés">
              <span className="px-2.5 py-1 rounded-md bg-white text-[11px] font-extrabold italic text-blue-800">VISA</span>
              <span className="px-2.5 py-1 rounded-md bg-white text-[11px] font-bold text-slate-800"><span className="text-red-600">●</span><span className="text-amber-500 -ml-1">●</span> Mastercard</span>
              <span className="px-2.5 py-1 rounded-md bg-sky-600 text-[11px] font-bold text-white">AMEX</span>
              <span className="px-2.5 py-1 rounded-md bg-yellow-400 text-[11px] font-bold text-slate-900">Interac</span>
              <span className="px-2.5 py-1 rounded-md bg-slate-700 text-[11px] font-semibold text-slate-200">🔒 Paiement sécurisé SSL</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="px-3 py-1.5 rounded-md border border-slate-600">🌐 Français</span>
              <span className="px-3 py-1.5 rounded-md border border-slate-600">$ CAD – Dollar canadien</span>
              <span className="px-3 py-1.5 rounded-md border border-slate-600">🇨🇦 Canada</span>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-slate-900 text-slate-400 text-xs">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-lg font-extrabold text-white tracking-tight">Kipepeo</span>
            <span>© 2026 Kipepeo inc. - 1450, avenue Laurier, Québec (Québec) G1S 1M4</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            {['Conditions d’utilisation et de vente', 'Avis de confidentialité', 'Témoins (cookies)', 'Accessibilité'].map((l) => (
              <button key={l} type="button" onClick={info} className="hover:text-white hover:underline">{l}</button>
            ))}
          </div>
        </div>
        <div className="border-t border-slate-800">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
            <p>Prototype académique (INF37607) - TP3 : client React connecté à l’API REST Kipepeo.</p>
            <Link to="/simulateur" className="hover:text-white underline underline-offset-2">Simulateur de partenaires</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

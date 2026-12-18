// VIEWMODEL — Catalogue : catégories, filtres, pagination, tri, produit sélectionné (fiche).
import { create } from 'zustand';
import type { CategorieDto, FiltresProduits, PagedProduits, ProduitDto, TriProduits } from '../models';
import { messageErreur } from '../services/apiClient';
import { catalogueService } from '../services/catalogueService';

const TAILLE = 24;

interface CatalogueState {
  categories: CategorieDto[];
  resultat: PagedProduits | null;
  filtres: FiltresProduits;
  chargement: boolean;
  erreur: string | null;
  produitSelectionne: ProduitDto | null;
  quantiteChoisie: number;

  nombrePages: () => number;
  chargerCategories: () => Promise<void>;
  chargerProduits: () => Promise<void>;
  rechercher: (q: string) => void;
  choisirCategorie: (categorie: string) => void;
  choisirSousCategorie: (categorie: string, sousCategorie: string) => void;
  changerTri: (tri: TriProduits) => void;
  changerPage: (page: number) => void;
  reinitialiserFiltres: () => void;
  ouvrirProduit: (p: ProduitDto) => void;
  fermerProduit: () => void;
  changerQuantiteChoisie: (q: number) => void;
}

const filtresInitiaux: FiltresProduits = { q: '', categorie: '', sousCategorie: '', page: 1, taille: TAILLE, tri: 'pertinence' };

export const useCatalogueViewModel = create<CatalogueState>((set, get) => {
  const appliquer = (patch: Partial<FiltresProduits>) => {
    set({ filtres: { ...get().filtres, ...patch } });
    void get().chargerProduits();
  };
  return {
    categories: [],
    resultat: null,
    filtres: filtresInitiaux,
    chargement: false,
    erreur: null,
    produitSelectionne: null,
    quantiteChoisie: 1,

    nombrePages: () => {
      const r = get().resultat;
      return r ? Math.max(1, Math.ceil(r.total / r.taille)) : 1;
    },

    chargerCategories: async () => {
      try { set({ categories: await catalogueService.categories() }); }
      catch (e) { set({ erreur: messageErreur(e) }); }
    },

    chargerProduits: async () => {
      set({ chargement: true, erreur: null });
      const filtres = get().filtres;
      try {
        const resultat = await catalogueService.produits(filtres);
        if (get().filtres === filtres) set({ resultat });
      } catch (e) {
        set({ erreur: messageErreur(e), resultat: null });
      } finally {
        set({ chargement: false });
      }
    },

    rechercher: (q) => appliquer({ q: q.trim(), categorie: '', sousCategorie: '', page: 1 }),
    choisirCategorie: (categorie) => appliquer({ categorie, sousCategorie: '', page: 1 }),
    choisirSousCategorie: (categorie, sousCategorie) => appliquer({ categorie, sousCategorie, page: 1 }),
    changerTri: (tri) => appliquer({ tri, page: 1 }),
    changerPage: (page) => appliquer({ page }),
    reinitialiserFiltres: () => appliquer({ ...filtresInitiaux }),

    ouvrirProduit: (p) => {
      set({ produitSelectionne: p, quantiteChoisie: 1 });
      // Rafraîchit la fiche (stock à jour) depuis GET /produits/{id}
      catalogueService.produit(p.id)
        .then((frais) => { if (get().produitSelectionne?.id === p.id) set({ produitSelectionne: frais }); })
        .catch(() => undefined);
    },
    fermerProduit: () => set({ produitSelectionne: null }),
    changerQuantiteChoisie: (q) => {
      const max = Math.max(1, get().produitSelectionne?.stock ?? 1);
      set({ quantiteChoisie: Math.min(Math.max(1, Math.floor(q) || 1), max) });
    },
  };
});

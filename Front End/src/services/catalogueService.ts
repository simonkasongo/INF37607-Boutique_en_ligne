// SERVICE — Catalogue public : /categories, /produits
import type { CategorieDto, FiltresProduits, PagedProduits, ProduitDto } from '../models';
import { api } from './apiClient';

export const catalogueService = {
  categories: () => api.get<CategorieDto[]>('/categories'),
  produits: (f: FiltresProduits) => {
    const p = new URLSearchParams();
    if (f.q) p.set('q', f.q);
    if (f.categorie) p.set('categorie', f.categorie);
    if (f.sousCategorie) p.set('sousCategorie', f.sousCategorie);
    p.set('page', String(f.page));
    p.set('taille', String(f.taille));
    p.set('tri', f.tri);
    return api.get<PagedProduits>(`/produits?${p.toString()}`);
  },
  produit: (id: number) => api.get<ProduitDto>(`/produits/${id}`),
};

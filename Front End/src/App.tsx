// Point d'assemblage des vues, routes et modales globales (architecture MVVM)
import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuthViewModel } from './viewmodels/useAuthViewModel';
import { useCatalogueViewModel } from './viewmodels/useCatalogueViewModel';
import AuthModal from './components/AuthModal';
import Footer from './components/Footer';
import Header from './components/Header';
import ProduitModal from './components/ProduitModal';
import ToastContainer from './components/ToastContainer';
import CatalogueView from './views/CatalogueView';
import CheckoutView from './views/CheckoutView';
import CommandesView from './views/CommandesView';
import CompteView from './views/CompteView';
import ConfirmationView from './views/ConfirmationView';
import PanierView from './views/PanierView';
import SimulateurView from './views/SimulateurView';

export default function App() {
  useEffect(() => {
    void useAuthViewModel.getState().initialiser();
    void useCatalogueViewModel.getState().chargerCategories();
  }, []);

  return (
    <BrowserRouter>
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<CatalogueView />} />
          <Route path="/panier" element={<PanierView />} />
          <Route path="/checkout" element={<CheckoutView />} />
          <Route path="/confirmation" element={<ConfirmationView />} />
          <Route path="/commandes" element={<CommandesView />} />
          <Route path="/compte" element={<CompteView />} />
          <Route path="/simulateur" element={<SimulateurView />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <AuthModal />
      <ProduitModal />
      <ToastContainer />
    </BrowserRouter>
  );
}

import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import ProduktePage from '@/pages/ProduktePage';
import KundenPage from '@/pages/KundenPage';
import BestellungenPage from '@/pages/BestellungenPage';
import SchnellbestellungPage from '@/pages/SchnellbestellungPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="produkte" element={<ProduktePage />} />
          <Route path="kunden" element={<KundenPage />} />
          <Route path="bestellungen" element={<BestellungenPage />} />
          <Route path="schnellbestellung" element={<SchnellbestellungPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import LebensmittelStammdatenPage from '@/pages/LebensmittelStammdatenPage';
import ZutatenMitNaehrwertenPage from '@/pages/ZutatenMitNaehrwertenPage';
import NaehrwertAnalysePage from '@/pages/NaehrwertAnalysePage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="lebensmittel-stammdaten" element={<LebensmittelStammdatenPage />} />
          <Route path="zutaten-mit-naehrwerten" element={<ZutatenMitNaehrwertenPage />} />
          <Route path="naehrwert-analyse" element={<NaehrwertAnalysePage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import PortfolioPage from './pages/PortfolioPage';
import AssetDetailPage from './pages/AssetDetailPage';
import BudgetVsActualPage from './pages/BudgetVsActualPage';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<PortfolioPage />} />
        <Route path="/properties/:id" element={<AssetDetailPage />} />
        <Route path="/budget" element={<BudgetVsActualPage />} />
      </Routes>
    </Layout>
  );
}

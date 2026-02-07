import { Routes, Route, Navigate } from 'react-router-dom';
import SignIn from './pages/AuthPages/SignIn';
import './App.css';

import AppLayout from './layout/AppLayout';
import Parties from './pages/parties/Parties';
import AddParty from './pages/parties/AddParty';
import Items from './pages/items/Items';
import AddItems from './pages/items/AddItems';
import Reports from './pages/reports/Reports';
import MasterData from './pages/master-data/MasterData';
import Dashboard from './pages/dashboard/Dashboard';
import Transactions from './pages/transactions/Transactions';
import UIShowcase from './pages/ui-showcase/UIShowcase';
import { LoadingProvider } from './context/LoadingContext';
import GlobalSpinner from './components/ui/GlobalSpinner';

function App() {
  return (
      <LoadingProvider>
        <GlobalSpinner />
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/signin" element={<SignIn />} />
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/parties" element={<Parties />} />
            <Route path="/parties/add-party" element={<AddParty />} />
            <Route path="/items" element={<Items />} />
          <Route path="/items/new" element={<AddItems />} />
          <Route path="/items/:id" element={<AddItems />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/master-data" element={<MasterData />} />
            <Route path="/ui-showcase" element={<UIShowcase />} />
          </Route>
        </Routes>
      </LoadingProvider>
  );
}

export default App;

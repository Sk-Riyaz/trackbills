import { Routes, Route, Navigate } from 'react-router-dom';
import SignIn from './pages/AuthPages/SignIn';
import './App.css';

import AppLayout from './layout/AppLayout';
import Parties from './pages/parties/Parties';
import AddParty from './pages/parties/AddParty';
import Items from './pages/items/Items';
import Reports from './pages/reports/Reports';
import MasterData from './pages/master-data/MasterData';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/signin" replace />} />
      <Route path="/signin" element={<SignIn />} />
      <Route element={<AppLayout />}>
        <Route path="/parties" element={<Parties />} />
        <Route path="/parties/add-party" element={<AddParty />} />
        <Route path="/items" element={<Items />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/master-data" element={<MasterData />} />
      </Route>
    </Routes>
  );
}

export default App;

import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import Layout from './components/Layout';
import PartyList from './components/parties/PartyList.jsx';
import PartyForm from './components/parties/PartyForm.jsx';
import ItemList from './components/items/ItemList.jsx';
import ItemDetail from './components/items/ItemDetail.jsx';
import ItemForm from './components/items/ItemForm.jsx';
import BulkItemForm from './components/items/BulkItemForm.jsx';
import TransactionList from './components/transactions/TransactionList.jsx';
import TransactionDetail from './components/transactions/TransactionDetail.jsx';
import TransactionForm from './components/transactions/TransactionForm.jsx';
import MasterData from './components/MasterData';
import ComponentShowcase from './components/ui/ComponentShowcase.jsx';
import './App.css';

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

function AppContent() {
  const navigate = useNavigate();

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={
          <div className="home-page">
            <div className="home-hero">
              <h1>Welcome to TrackBills</h1>
              <p>Complete business management solution for inventory, parties, and transactions</p>
            </div>

            <div className="home-stats">
              <div className="stat-card" onClick={() => navigate('/parties')}>
                <span className="stat-icon">👥</span>
                <h3>Parties</h3>
                <p>Manage customers & suppliers</p>
              </div>
              <div className="stat-card" onClick={() => navigate('/items')}>
                <span className="stat-icon">📦</span>
                <h3>Items</h3>
                <p>Track inventory & stock</p>
              </div>
              <div className="stat-card" onClick={() => navigate('/transactions')}>
                <span className="stat-icon">💰</span>
                <h3>Transactions</h3>
                <p>Record sales & purchases</p>
              </div>
              <div className="stat-card" onClick={() => navigate('/master-data')}>
                <span className="stat-icon">📚</span>
                <h3>Master Data</h3>
                <p>Categories & Units</p>
              </div>
              <div className="stat-card" onClick={() => navigate('/ui-showcase')} style={{ border: '2px solid #3b82f6' }}>
                <span className="stat-icon">🎨</span>
                <h3>UI Components</h3>
                <p>View component library</p>
              </div>
            </div>
          </div>
        } />

        <Route path="/ui-showcase" element={<ComponentShowcase />} />

        <Route path="/parties" element={<PartyList />} />
        <Route path="/parties/new" element={<PartyForm />} />
        <Route path="/parties/:id/edit" element={<PartyForm />} />

        <Route path="/master-data" element={<MasterData />} />

        <Route path="/items" element={<ItemList />} />
        <Route path="/items/new" element={<ItemForm />} />
        <Route path="/items/bulk" element={<BulkItemForm />} />
        <Route path="/items/:id" element={<ItemDetail />} />
        <Route path="/items/:id/edit" element={<ItemForm />} />

        <Route path="/transactions" element={<TransactionList />} />
        <Route path="/transactions/purchases/new" element={<TransactionForm />} />
        <Route path="/transactions/sales/new" element={<TransactionForm />} />
        <Route path="/transactions/:id" element={<TransactionDetail />} />
        <Route path="/transactions/:id/edit" element={<TransactionForm />} />
      </Route>
    </Routes>
  );
}

export default App;

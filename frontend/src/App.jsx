import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import PartyList from './components/parties/PartyList.jsx';
import PartyForm from './components/parties/PartyForm.jsx';
import ItemList from './components/items/ItemList.jsx';
import ItemDetail from './components/items/ItemDetail.jsx';
import ItemForm from './components/items/ItemForm.jsx';
import BulkItemForm from './components/items/BulkItemForm.jsx';
import MasterData from './components/MasterData';
import './App.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={
            <div className="home-page">
              <div className="home-hero">
                <h1>Welcome to TrackBills</h1>
                <p>Complete business management solution for inventory, parties, and transactions</p>
              </div>

              <div className="home-stats">
                <div className="stat-card">
                  <span className="stat-icon">👥</span>
                  <h3>Parties</h3>
                  <p>Manage customers & suppliers</p>
                </div>
                <div className="stat-card">
                  <span className="stat-icon">📦</span>
                  <h3>Items</h3>
                  <p>Track inventory & stock</p>
                </div>
                <div className="stat-card">
                  <span className="stat-icon">💰</span>
                  <h3>Transactions</h3>
                  <p>Record sales & purchases</p>
                </div>
                <div className="stat-card">
                  <span className="stat-icon">📚</span>
                  <h3>Master Data</h3>
                  <p>Categories & Units</p>
                </div>
              </div>
            </div>
          } />

          <Route path="/parties" element={<PartyList />} />
          <Route path="/parties/new" element={<PartyForm />} />
          <Route path="/parties/:id/edit" element={<PartyForm />} />

          <Route path="/master-data" element={<MasterData />} />

          <Route path="/items" element={<ItemList />} />
          <Route path="/items/new" element={<ItemForm />} />
          <Route path="/items/bulk" element={<BulkItemForm />} />
          <Route path="/items/:id" element={<ItemDetail />} />
          <Route path="/items/:id/edit" element={<ItemForm />} />

          <Route path="/transactions" element={
            <div className="coming-soon">
              <h2>💰 Transactions</h2>
              <p>Coming soon...</p>
            </div>
          } />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;


import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import PartyList from './components/PartyList';
import PartyForm from './components/PartyForm';
import './App.css';

function App() {
  return (
    <Router>
      <div className="app">
        <nav className="navbar">
          <div className="nav-container">
            <Link to="/" className="nav-brand">
              📊 TrackBills
            </Link>
            <div className="nav-links">
              <Link to="/parties" className="nav-link">
                Parties
              </Link>
              <Link to="/items" className="nav-link">
                Items
              </Link>
              <Link to="/transactions" className="nav-link">
                Transactions
              </Link>
            </div>
          </div>
        </nav>

        <main className="main-content">
          <Routes>
            <Route path="/" element={
              <div className="home">
                <h1>Welcome to TrackBills</h1>
                <p>Manage your inventory, transactions, and business operations</p>
                <div className="home-cards">
                  <Link to="/parties" className="home-card">
                    <h3>👥 Parties</h3>
                    <p>Manage customers and suppliers</p>
                  </Link>
                  <div className="home-card disabled">
                    <h3>📦 Items</h3>
                    <p>Coming soon...</p>
                  </div>
                  <div className="home-card disabled">
                    <h3>💰 Transactions</h3>
                    <p>Coming soon...</p>
                  </div>
                </div>
              </div>
            } />
            <Route path="/parties" element={<PartyList />} />
            <Route path="/parties/new" element={<PartyForm />} />
            <Route path="/parties/:id/edit" element={<PartyForm />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;

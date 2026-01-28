import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import Layout from './components/Layout';
import PartyList from './components/parties/PartyList.jsx';
import PartyForm from './components/parties/PartyForm.jsx';
import BulkPartyForm from './components/parties/BulkPartyForm.jsx';
import ItemList from './components/items/ItemList.jsx';
import ItemDetail from './components/items/ItemDetail.jsx';
import ItemForm from './components/items/ItemForm.jsx';
import BulkItemForm from './components/items/BulkItemForm.jsx';
import TransactionList from './components/transactions/TransactionList.jsx';
import TransactionDetail from './components/transactions/TransactionDetail.jsx';
import TransactionForm from './components/transactions/TransactionForm.jsx';
import ProfitLossReport from './components/reports/ProfitLossReport.jsx';
import ReportsList from './components/reports/ReportsList.jsx';
import ItemWiseProfitLossReport from './components/reports/ItemWiseProfitLossReport.jsx';
import BillWiseProfitReport from './components/reports/BillWiseProfitReport.jsx';
import MasterData from './components/MasterData';
import ComponentShowcase from './components/ui/ComponentShowcase.jsx';
import { OrganizationSetup } from './components/auth/OrganizationSetup.jsx';
import { RequireAuth } from './components/auth/RequireAuth.jsx';
import { AuthenticationTitle as Login } from './components/auth/Login.jsx';

// MUI Components
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';

// Icons
import PeopleIcon from '@mui/icons-material/People';
import InventoryIcon from '@mui/icons-material/Inventory';
import BookIcon from '@mui/icons-material/Book';
import PaidIcon from '@mui/icons-material/Paid';
import PaletteIcon from '@mui/icons-material/Palette';
import AssessmentIcon from '@mui/icons-material/Assessment';

// Removed import './App.css';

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
      <Route path="/login" element={<Login />} />
      <Route path="/setup-organization" element={
        <RequireAuth>
          <OrganizationSetup />
        </RequireAuth>
      } />
      <Route path="/" element={
        <RequireAuth>
          <Layout />
        </RequireAuth>
      }>
        <Route
          index
          element={
            <Box sx={{ p: 3 }}>
              <Box sx={{ textAlign: 'center', my: 4 }}>
                <Typography variant="h3" component="h1" gutterBottom>
                  Welcome to TrackBills
                </Typography>
                <Typography variant="h6" color="text.secondary">
                  Complete business management solution for inventory, parties, and transactions
                </Typography>
              </Box>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: 3,
                  mt: 4,
                }}
              >
                <Paper
                  elevation={3}
                  sx={{
                    p: 3,
                    textAlign: 'center',
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                  onClick={() => navigate('/parties')}
                >
                  <PeopleIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
                  <Typography variant="h6" gutterBottom>Parties</Typography>
                  <Typography variant="body2" color="text.secondary">Manage customers & suppliers</Typography>
                </Paper>
                <Paper
                  elevation={3}
                  sx={{
                    p: 3,
                    textAlign: 'center',
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                  onClick={() => navigate('/items')}
                >
                  <InventoryIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
                  <Typography variant="h6" gutterBottom>Items</Typography>
                  <Typography variant="body2" color="text.secondary">Track inventory & stock</Typography>
                </Paper>
                <Paper
                  elevation={3}
                  sx={{
                    p: 3,
                    textAlign: 'center',
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                  onClick={() => navigate('/transactions')}
                >
                  <PaidIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
                  <Typography variant="h6" gutterBottom>Transactions</Typography>
                  <Typography variant="body2" color="text.secondary">Record sales & purchases</Typography>
                </Paper>
                <Paper
                  elevation={3}
                  sx={{
                    p: 3,
                    textAlign: 'center',
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                  onClick={() => navigate('/reports')}
                >
                  <AssessmentIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
                  <Typography variant="h6" gutterBottom>Reports</Typography>
                  <Typography variant="body2" color="text.secondary">Profit & Loss Analysis</Typography>
                </Paper>
                <Paper
                  elevation={3}
                  sx={{
                    p: 3,
                    textAlign: 'center',
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                  onClick={() => navigate('/master-data')}
                >
                  <BookIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
                  <Typography variant="h6" gutterBottom>Master Data</Typography>
                  <Typography variant="body2" color="text.secondary">Categories & Units</Typography>
                </Paper>
                <Paper
                  elevation={3}
                  sx={{
                    p: 3,
                    textAlign: 'center',
                    cursor: 'pointer',
                    '&:hover': { bgcolor: 'action.hover' },
                    border: '2px solid', borderColor: 'primary.main' // Custom border for UI showcase
                  }}
                  onClick={() => navigate('/ui-showcase')}
                >
                  <PaletteIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
                  <Typography variant="h6" gutterBottom>UI Components</Typography>
                  <Typography variant="body2" color="text.secondary">View component library</Typography>
                </Paper>
              </Box>
            </Box>
          }
        />

        <Route path="/ui-showcase" element={<ComponentShowcase />} />

        <Route path="/parties" element={<PartyList />} />
        <Route path="/parties/new" element={<PartyForm />} />
        <Route path="/parties/bulk" element={<BulkPartyForm />} />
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

        <Route path="/reports" element={<ReportsList />} />
        <Route path="/reports/profit-loss" element={<ProfitLossReport />} />
        <Route path="/reports/item-profit-loss" element={<ItemWiseProfitLossReport />} />
        <Route path="/reports/bill-profit-loss" element={<BillWiseProfitReport />} />
      </Route>
    </Routes>
  );
}

export default App;
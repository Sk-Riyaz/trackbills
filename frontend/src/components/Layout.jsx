import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import MuiAppBar from '@mui/material/AppBar';
import MuiToolbar from '@mui/material/Toolbar';
import MuiButton from '@mui/material/Button';
import MuiDrawer from '@mui/material/Drawer';
import MuiList from '@mui/material/List';
import MuiListItemButton from '@mui/material/ListItemButton';
import MuiListItemIcon from '@mui/material/ListItemIcon';
import MuiListItemText from '@mui/material/ListItemText';
import MuiBox from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import SettingsIcon from '@mui/icons-material/Settings';

// Icons for navigation
import PeopleIcon from '@mui/icons-material/People';
import InventoryIcon from '@mui/icons-material/Inventory';
import BookIcon from '@mui/icons-material/Book';
import PaidIcon from '@mui/icons-material/Paid';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import SellIcon from '@mui/icons-material/Sell';

// Removed import './Layout.css';

const drawerWidth = 240;

function Layout() {
    const location = useLocation();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);

    const handleDrawerToggle = () => {
        setMobileOpen(!mobileOpen);
    };

    const menuItems = [
        { text: 'Parties', icon: <PeopleIcon />, path: '/parties' },
        { text: 'Items', icon: <InventoryIcon />, path: '/items' },
        { text: 'Master Data', icon: <BookIcon />, path: '/master-data' },
        { text: 'Transactions', icon: <PaidIcon />, path: '/transactions' },
    ];

    const drawer = (
        <MuiBox>
            <MuiToolbar sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
                <Typography variant="h6" noWrap component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <span role="img" aria-label="chart">📊</span>
                    <span style={{ fontWeight: 'bold' }}>TrackBills</span>
                </Typography>
            </MuiToolbar>
            <MuiList>
                {menuItems.map((item) => (
                    <MuiListItemButton
                        key={item.text}
                        onClick={() => navigate(item.path)}
                        selected={location.pathname.startsWith(item.path)}
                        sx={{ py: 1.5 }}
                    >
                        <MuiListItemIcon>{item.icon}</MuiListItemIcon>
                        <MuiListItemText primary={item.text} />
                    </MuiListItemButton>
                ))}
            </MuiList>
        </MuiBox>
    );

    return (
        <MuiBox sx={{ display: 'flex' }}>
            <MuiAppBar
                position="fixed"
                sx={{
                    width: { sm: `calc(100% - ${drawerWidth}px)` },
                    ml: { sm: `${drawerWidth}px` },
                    bgcolor: 'background.default',
                    color: 'text.primary',
                    boxShadow: 'sm',
                }}
            >
                <MuiToolbar sx={{ justifyContent: 'space-between' }}>
                    <IconButton
                        color="inherit"
                        aria-label="open drawer"
                        edge="start"
                        onClick={handleDrawerToggle}
                        sx={{ mr: 2, display: { sm: 'none' } }}
                    >
                        <MenuIcon />
                    </IconButton>
                    <MuiBox sx={{ flexGrow: 1, display: { xs: 'none', sm: 'block' } }} /> {/* Spacer */}
                    <MuiBox sx={{ display: 'flex', gap: 1 }}>
                        <MuiButton
                            onClick={() => navigate('/transactions/purchases/new?type=purchase')}
                            variant="contained"
                            color="primary"
                            startIcon={<ShoppingCartIcon />}
                            size="small"
                        >
                            Add Purchase
                        </MuiButton>
                        <MuiButton
                            onClick={() => navigate('/transactions/sales/new?type=sale')}
                            variant="contained"
                            color="success"
                            startIcon={<SellIcon />}
                            size="small"
                        >
                            Add Sale
                        </MuiButton>
                    </MuiBox>
                    <IconButton color="inherit" sx={{ ml: 1 }}>
                        <SettingsIcon />
                    </IconButton>
                </MuiToolbar>
            </MuiAppBar>
            <MuiBox
                component="nav"
                sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
                aria-label="mailbox folders"
            >
                {/* Mobile Drawer */}
                <MuiDrawer
                    variant="temporary"
                    open={mobileOpen}
                    onClose={handleDrawerToggle}
                    ModalProps={{
                        keepMounted: true, // Better open performance on mobile.
                    }}
                    sx={{
                        display: { xs: 'block', sm: 'none' },
                        '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
                    }}
                >
                    {drawer}
                </MuiDrawer>
                {/* Desktop Drawer */}
                <MuiDrawer
                    variant="permanent"
                    sx={{
                        display: { xs: 'none', sm: 'block' },
                        '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
                    }}
                    open
                >
                    {drawer}
                </MuiDrawer>
            </MuiBox>
            <MuiBox
                component="main"
                sx={{
                    flexGrow: 1,
                    p: 3,
                    width: { sm: `calc(100% - ${drawerWidth}px)` },
                    mt: {
                        xs: '56px',
                        sm: '64px'
                    }
                }}
            >
                <Outlet />
            </MuiBox>
        </MuiBox>
    );
}

export default Layout;
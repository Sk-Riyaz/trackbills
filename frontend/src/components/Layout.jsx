import { useState, useEffect } from 'react';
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
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Avatar from '@mui/material/Avatar';
import Menu from '@mui/material/Menu';
import MuiMenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import Logout from '@mui/icons-material/Logout';
import authService from '../services/authService';

// Icons
import MenuIcon from '@mui/icons-material/Menu';
import SettingsIcon from '@mui/icons-material/Settings';
import PeopleIcon from '@mui/icons-material/People';
import InventoryIcon from '@mui/icons-material/Inventory';
import BookIcon from '@mui/icons-material/Book';
import PaidIcon from '@mui/icons-material/Paid';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import SellIcon from '@mui/icons-material/Sell';
import AssessmentIcon from '@mui/icons-material/Assessment';

const drawerWidth = 240;

function Layout() {
    const location = useLocation();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);

    const handleDrawerToggle = () => {
        setMobileOpen(!mobileOpen);
    };

    const [user, setUser] = useState(null);
    const [anchorEl, setAnchorEl] = useState(null);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const userData = await authService.getUser();
                setUser(userData);
            } catch (error) {
                console.error("Failed to fetch user", error);
            }
        };
        fetchUser();
    }, []);

    const handleClose = () => {
        setAnchorEl(null);
    };

    const handleLogout = () => {
        authService.logout();
        handleClose();
    };

    const menuItems = [
        { text: 'Parties', icon: <PeopleIcon />, path: '/parties' },
        { text: 'Items', icon: <InventoryIcon />, path: '/items' },
        { text: 'Transactions', icon: <PaidIcon />, path: '/transactions' },
        { text: 'Reports', icon: <AssessmentIcon />, path: '/reports' },
        { text: 'Master Data', icon: <BookIcon />, path: '/master-data' },
    ];

    const drawer = (
        <MuiBox sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            {/* App Logo/Title */}
            <MuiBox
                sx={{
                    p: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: 64,
                }}
            >
                <AssessmentIcon sx={{ fontSize: 32, color: 'primary.main', mr: 1 }} />
                <Typography variant="h5" component="div" sx={{ fontWeight: 700, color: 'primary.main' }}>
                    TrackBills
                </Typography>
            </MuiBox>

            <Divider />

            {/* Navigation Menu */}
            <MuiList sx={{ flexGrow: 1, pt: 2 }}>
                {menuItems.map((item) => (
                    <MuiListItemButton
                        key={item.text}
                        onClick={() => {
                            navigate(item.path);
                            setMobileOpen(false); // Close mobile drawer on navigation
                        }}
                        selected={location.pathname.startsWith(item.path)}
                        sx={{
                            mx: 1,
                            mb: 0.5,
                            borderRadius: 1,
                            '&.Mui-selected': {
                                bgcolor: 'primary.main',
                                color: 'primary.contrastText',
                                '&:hover': {
                                    bgcolor: 'primary.dark',
                                },
                                '& .MuiListItemIcon-root': {
                                    color: 'primary.contrastText',
                                },
                            },
                            '&:hover': {
                                bgcolor: 'action.hover',
                            },
                        }}
                    >
                        <MuiListItemIcon
                            sx={{
                                color: location.pathname.startsWith(item.path)
                                    ? 'inherit'
                                    : 'action.active',
                            }}
                        >
                            {item.icon}
                        </MuiListItemIcon>
                        <MuiListItemText
                            primary={item.text}
                            primaryTypographyProps={{
                                fontWeight: location.pathname.startsWith(item.path) ? 600 : 400,
                            }}
                        />
                    </MuiListItemButton>
                ))}
            </MuiList>
        </MuiBox>
    );

    return (
        <MuiBox sx={{ display: 'flex', minHeight: '100vh' }}>
            {/* App Bar */}
            <MuiAppBar
                position="fixed"
                elevation={1}
                sx={{
                    width: { sm: `calc(100% - ${drawerWidth}px)` },
                    ml: { sm: `${drawerWidth}px` },
                    bgcolor: 'background.paper',
                    color: 'text.primary',
                }}
            >
                <MuiToolbar>
                    {/* Mobile Menu Button */}
                    <IconButton
                        color="inherit"
                        aria-label="open drawer"
                        edge="start"
                        onClick={handleDrawerToggle}
                        sx={{ mr: 2, display: { sm: 'none' } }}
                    >
                        <MenuIcon />
                    </IconButton>

                    {/* Spacer */}
                    <MuiBox sx={{ flexGrow: 1 }} />

                    {/* Quick Action Buttons */}
                    <MuiBox sx={{ display: 'flex', gap: 1, mr: 1 }}>
                        <MuiButton
                            onClick={() => navigate('/transactions/purchases/new?type=purchase')}
                            variant="contained"
                            color="info"
                            startIcon={<ShoppingCartIcon />}
                            size="small"
                            sx={{ textTransform: 'none' }}
                        >
                            Purchase
                        </MuiButton>
                        <MuiButton
                            onClick={() => navigate('/transactions/sales/new?type=sale')}
                            variant="contained"
                            color="success"
                            startIcon={<SellIcon />}
                            size="small"
                            sx={{ textTransform: 'none' }}
                        >
                            Sale
                        </MuiButton>
                    </MuiBox>

                    {/* Settings Button */}
                    {/* User Menu & Settings */}
                    <Tooltip title="Account settings">
                        <IconButton
                            onClick={(event) => setAnchorEl(event.currentTarget)}
                            size="small"
                            sx={{ ml: 2 }}
                            aria-controls={Boolean(anchorEl) ? 'account-menu' : undefined}
                            aria-haspopup="true"
                            aria-expanded={Boolean(anchorEl) ? 'true' : undefined}
                        >
                            <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
                                {user?.username?.charAt(0).toUpperCase() || 'U'}
                            </Avatar>
                        </IconButton>
                    </Tooltip>

                    <Menu
                        anchorEl={anchorEl}
                        id="account-menu"
                        open={Boolean(anchorEl)}
                        onClose={handleClose}
                        onClick={handleClose}
                        PaperProps={{
                            elevation: 0,
                            sx: {
                                overflow: 'visible',
                                filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
                                mt: 1.5,
                                '& .MuiAvatar-root': {
                                    width: 32,
                                    height: 32,
                                    ml: -0.5,
                                    mr: 1,
                                },
                                '&:before': {
                                    content: '""',
                                    display: 'block',
                                    position: 'absolute',
                                    top: 0,
                                    right: 14,
                                    width: 10,
                                    height: 10,
                                    bgcolor: 'background.paper',
                                    transform: 'translateY(-50%) rotate(45deg)',
                                    zIndex: 0,
                                },
                            },
                        }}
                        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                    >
                        <MuiMenuItem onClick={() => navigate('/profile')}>
                            <Avatar /> Profile
                        </MuiMenuItem>
                        <MuiMenuItem onClick={() => navigate('/settings')}>
                            <SettingsIcon sx={{ mr: 1.5 }} /> Settings
                        </MuiMenuItem>
                        <Divider />
                        <MuiMenuItem onClick={handleLogout}>
                            <ListItemIcon>
                                <Logout fontSize="small" />
                            </ListItemIcon>
                            Logout
                        </MuiMenuItem>
                    </Menu>
                </MuiToolbar>
            </MuiAppBar>

            {/* Sidebar Navigation */}
            <MuiBox
                component="nav"
                sx={{
                    width: { sm: drawerWidth },
                    flexShrink: { sm: 0 },
                }}
            >
                {/* Mobile Drawer */}
                <MuiDrawer
                    variant="temporary"
                    open={mobileOpen}
                    onClose={handleDrawerToggle}
                    ModalProps={{
                        keepMounted: true, // Better open performance on mobile
                    }}
                    sx={{
                        display: { xs: 'block', sm: 'none' },
                        '& .MuiDrawer-paper': {
                            boxSizing: 'border-box',
                            width: drawerWidth,
                            bgcolor: 'background.default',
                        },
                    }}
                >
                    {drawer}
                </MuiDrawer>

                {/* Desktop Drawer */}
                <MuiDrawer
                    variant="permanent"
                    sx={{
                        display: { xs: 'none', sm: 'block' },
                        '& .MuiDrawer-paper': {
                            boxSizing: 'border-box',
                            width: drawerWidth,
                            bgcolor: 'background.default',
                            borderRight: 1,
                            borderColor: 'divider',
                        },
                    }}
                    open
                >
                    {drawer}
                </MuiDrawer>
            </MuiBox>

            {/* Main Content Area */}
            <MuiBox
                component="main"
                sx={{
                    flexGrow: 1,
                    p: 3,
                    width: { sm: `calc(100% - ${drawerWidth}px)` },
                    minHeight: '100vh',
                    bgcolor: 'background.default',
                    mt: ['56px', '64px'], // Offset for AppBar
                }}
            >
                <Outlet />
            </MuiBox>
        </MuiBox>
    );
}

export default Layout;
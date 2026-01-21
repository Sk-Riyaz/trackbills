import { Outlet, Link, useLocation } from 'react-router-dom';
import './Layout.css';

function Layout() {
    const location = useLocation();

    const isActive = (path) => {
        return location.pathname.startsWith(path) ? 'active' : '';
    };

    return (
        <div className="layout">
            {/* Left Sidebar */}
            <aside className="sidebar">
                <div className="sidebar-brand">
                    <span className="brand-icon">📊</span>
                    <span className="brand-text">TrackBills</span>
                </div>

                <nav className="sidebar-nav">
                    <Link to="/parties" className={`nav-item ${isActive('/parties')}`}>
                        <span className="nav-icon">👥</span>
                        <span className="nav-text">Parties</span>
                    </Link>

                    <Link to="/items" className={`nav-item ${isActive('/items')}`}>
                        <span className="nav-icon">📦</span>
                        <span className="nav-text">Items</span>
                    </Link>

                    <Link to="/master-data" className={`nav-item ${isActive('/master-data')}`}>
                        <span className="nav-icon">📚</span>
                        <span className="nav-text">Master Data</span>
                    </Link>

                    <Link to="/transactions" className={`nav-item ${isActive('/transactions')}`}>
                        <span className="nav-icon">💰</span>
                        <span className="nav-text">Transactions</span>
                    </Link>
                </nav>
            </aside>

            {/* Main Content Area */}
            <div className="main-wrapper">
                {/* Header */}
                <header className="header">
                    <div className="header-actions">
                        <Link to="/transactions/purchases/new?type=purchase" className="btn btn-purchase">
                            <span className="btn-icon">📥</span>
                            Add Purchase
                        </Link>
                        <Link to="/transactions/sales/new?type=sale" className="btn btn-sale">
                            <span className="btn-icon">📤</span>
                            Add Sale
                        </Link>
                    </div>

                    <div className="header-user">
                        <button className="user-icon">
                            <span>⚙️</span>
                        </button>
                    </div>
                </header>

                {/* Page Content */}
                <main className="content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default Layout;

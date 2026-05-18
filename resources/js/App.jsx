import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './hooks/useAuthStore';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VerifyFailedPage from './pages/VerifyFailedPage';
import DashboardPage from './pages/DashboardPage';
import ProductsPage from './pages/ProductsPage';
import InventoryPage from './pages/InventoryPage';
import SalesPage from './pages/SalesPage';
import POSPage from './pages/POSPage';
import PurchaseOrdersPage from './pages/PurchaseOrdersPage';
import BranchesPage from './pages/BranchesPage';
import StockTransferPage from './pages/StockTransferPage';
import AnalyticsPage from './pages/AnalyticsPage';
import NotificationsPage from './pages/NotificationsPage';
import SuppliersPage from './pages/SuppliersPage';
import ReportsPage from './pages/ReportsPage';
import UsersPage from './pages/UsersPage';

function PrivateRoute({ children }) {
    const token = useAuthStore((s) => s.token);
    return token ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
    const token = useAuthStore((s) => s.token);
    return !token ? children : <Navigate to="/dashboard" replace />;
}

export default function App() {
    return (
        <Routes>
            {/* Public */}
            <Route path="/login"         element={<PublicRoute><LoginPage /></PublicRoute>} />
            <Route path="/register"      element={<PublicRoute><RegisterPage /></PublicRoute>} />
            <Route path="/verify-failed" element={<VerifyFailedPage />} />

            {/* Protected */}
            <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard"         element={<DashboardPage />} />
                <Route path="products"          element={<ProductsPage />} />
                <Route path="inventory"         element={<InventoryPage />} />
                <Route path="sales"             element={<SalesPage />} />
                <Route path="pos"               element={<POSPage />} />
                <Route path="purchase-orders"   element={<PurchaseOrdersPage />} />
                <Route path="stock-transfers"   element={<StockTransferPage />} />
                <Route path="branches"          element={<BranchesPage />} />
                <Route path="suppliers"         element={<SuppliersPage />} />
                <Route path="analytics"         element={<AnalyticsPage />} />
                <Route path="reports"           element={<ReportsPage />} />
                <Route path="notifications"     element={<NotificationsPage />} />
                <Route path="users"             element={<UsersPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
    );
}

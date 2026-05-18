import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../hooks/useAuthStore';
import toast from 'react-hot-toast';

// FIX #1 & #2: Role-based nav items
const ALL_NAV = [
    { path:'/dashboard',        label:'Dashboard',        icon:'📊', roles:['owner','branch_manager','sales_staff'] },
    { path:'/pos',              label:'Sales POS',        icon:'🛒', roles:['owner','branch_manager','sales_staff'] },
    { path:'/sales',            label:'Sales History',    icon:'📋', roles:['owner','branch_manager','sales_staff'] },
    { path:'/inventory',        label:'Inventory',        icon:'📦', roles:['owner','branch_manager','sales_staff'] },
    { path:'/products',         label:'Product Catalog',  icon:'🏷️',  roles:['owner','branch_manager'] },
    { path:'/stock-transfers',  label:'Stock Transfers',  icon:'🔄', roles:['owner','branch_manager'] },
    { path:'/purchase-orders',  label:'Purchase Orders',  icon:'📃', roles:['owner','branch_manager'] },
    { path:'/suppliers',        label:'Suppliers',        icon:'🏭', roles:['owner','branch_manager'] },
    { path:'/branches',         label:'Branch Mgmt',      icon:'🏪', roles:['owner'] },              // Owner only
    { path:'/users',            label:'Users',            icon:'👥', roles:['owner'] },              // Owner only
    { path:'/analytics',        label:'AI Analytics',     icon:'🤖', roles:['owner','branch_manager'] },
    { path:'/reports',          label:'Reports',          icon:'📈', roles:['owner','branch_manager'] },
    { path:'/notifications',    label:'Notifications',    icon:'🔔', roles:['owner','branch_manager','sales_staff'] },
];

const ROLE_LABELS = {
    owner:          '👑 Owner',
    branch_manager: '🏪 Branch Manager',
    sales_staff:    '💼 Sales Staff',
};

export default function Layout() {
    const { user, logout }  = useAuthStore();
    const navigate           = useNavigate();
    const [collapsed, setCollapsed] = useState(false);

    const handleLogout = async () => {
        await logout();
        toast.success('Logged out');
        navigate('/login');
    };

    const visibleNav = ALL_NAV.filter(item => item.roles.includes(user?.role));

    return (
        <div className="flex h-screen bg-gray-100 overflow-hidden">
            {/* ── Sidebar ── */}
            <aside className={`${collapsed ? 'w-16' : 'w-64'} bg-blue-950 text-white flex flex-col transition-all duration-300 shrink-0`}>

                {/* Logo */}
                <div className={`flex items-center border-b border-blue-800 h-14 px-3 ${collapsed ? 'justify-center' : 'justify-between'}`}>
                    {!collapsed && (
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="text-xl">⚡</span>
                                <span className="font-bold text-base">ElectroStock</span>
                            </div>
                            <p className="text-blue-400 text-xs">Inventory Management</p>
                        </div>
                    )}
                    <button onClick={() => setCollapsed(!collapsed)}
                        className="text-blue-400 hover:text-white text-sm p-1 rounded hover:bg-blue-800 transition-colors">
                        {collapsed ? '▶' : '◀'}
                    </button>
                </div>

                {/* Nav */}
                <nav className="flex-1 overflow-y-auto py-2 space-y-0.5">
                    {visibleNav.map((item) => (
                        <NavLink key={item.path} to={item.path}
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-3 py-2.5 text-sm transition-colors rounded-lg mx-1 ${
                                    isActive
                                        ? 'bg-blue-600 text-white font-medium'
                                        : 'text-blue-200 hover:bg-blue-800 hover:text-white'
                                }`
                            }>
                            <span className="text-base shrink-0">{item.icon}</span>
                            {!collapsed && <span className="truncate">{item.label}</span>}
                        </NavLink>
                    ))}
                </nav>

                {/* User info */}
                <div className={`border-t border-blue-800 p-3 ${collapsed ? 'flex justify-center' : ''}`}>
                    {collapsed ? (
                        <button onClick={handleLogout} title="Logout" className="text-blue-300 hover:text-white text-lg">🚪</button>
                    ) : (
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold shrink-0">
                                    {user?.name?.[0]?.toUpperCase() || '?'}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-sm font-medium truncate">{user?.name}</p>
                                    <p className="text-xs text-blue-300">{ROLE_LABELS[user?.role] || user?.role}</p>
                                </div>
                            </div>
                            {user?.branch && <p className="text-xs text-blue-400 truncate mb-2 ml-10">📍 {user.branch.name}</p>}
                            <button onClick={handleLogout}
                                className="w-full text-left text-xs text-blue-300 hover:text-white py-1.5 px-2 rounded hover:bg-blue-800 transition-colors flex items-center gap-2">
                                <span>🚪</span> Sign Out
                            </button>
                        </div>
                    )}
                </div>
            </aside>

            {/* ── Main content ── */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Top bar */}
                <header className="bg-white border-b h-14 flex items-center justify-between px-6 shrink-0 shadow-sm">
                    <div />
                    <div className="flex items-center gap-3">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                            user?.role === 'owner'          ? 'bg-purple-100 text-purple-700' :
                            user?.role === 'branch_manager' ? 'bg-blue-100 text-blue-700' :
                            'bg-gray-100 text-gray-700'
                        }`}>
                            {ROLE_LABELS[user?.role]}
                        </span>
                        {user?.branch && <span className="text-xs text-gray-500">📍 {user.branch.name}</span>}
                    </div>
                </header>

                <main className="flex-1 overflow-auto">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuthStore } from '../hooks/useAuthStore';

// Register Chart.js components
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    PointElement,
    LineElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    PointElement,
    LineElement
);

function StatCard({ icon, label, value, subtext, color }) {
    return (
        <div className={`bg-white rounded-2xl shadow-sm p-6 flex items-center gap-4 border border-gray-100 hover:shadow-md transition-shadow`}>
            <div className={`text-3xl p-3 rounded-xl bg-opacity-10 ${color.replace('border-', 'bg-').replace('-500', '')} ${color.replace('border-', 'text-')}`}>
                {icon}
            </div>
            <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{label}</p>
                <p className="text-2xl font-bold text-gray-800 mt-1">{value}</p>
                {subtext && <p className="text-xs text-gray-500 mt-1">{subtext}</p>}
            </div>
        </div>
    );
}

export default function DashboardPage() {
    const { user } = useAuthStore();
    const [data, setData] = useState(null);
    const [branches, setBranches] = useState([]);
    const [selectedBranch, setSelectedBranch] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user?.role === 'owner') {
            api.get('/branches')
                .then(r => setBranches(r.data))
                .catch(console.error);
        }
    }, [user]);

    const loadDashboard = () => {
        setLoading(true);
        const params = {};
        if (selectedBranch) params.branch_id = selectedBranch;

        api.get('/dashboard', { params })
            .then(r => setData(r.data))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        loadDashboard();
        // Auto-refresh every 60 seconds
        const timer = setInterval(loadDashboard, 60000);
        return () => clearInterval(timer);
    }, [selectedBranch]);

    if (loading && !data) {
        return (
            <div className="flex flex-col items-center justify-center h-[80vh] text-gray-500">
                <svg className="animate-spin h-10 w-10 text-blue-600 mb-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                <p className="text-sm font-medium">Assembling premium dashboard analytics...</p>
            </div>
        );
    }

    // Prepare chart data for branch-wise sales insights
    const branchNames = data?.branch_performance?.map(bp => bp.branch.name) || [];
    const branchSales = data?.branch_performance?.map(bp => bp.sales) || [];
    
    const branchSalesChartData = {
        labels: branchNames.map(name => name.replace('ElectroStock - ', '')),
        datasets: [{
            label: 'Sales Revenue (Rs.)',
            data: branchSales,
            backgroundColor: ['rgba(59, 130, 246, 0.85)', 'rgba(168, 85, 247, 0.85)'],
            borderColor: ['#3b82f6', '#a855f7'],
            borderWidth: 1.5,
            borderRadius: 8,
        }]
    };

    const reviewSentimentChartData = {
        labels: ['Positive 🟢', 'Neutral 🟡', 'Negative 🔴'],
        datasets: [{
            data: [
                data?.sentiment_distribution?.positive ?? 0,
                data?.sentiment_distribution?.neutral ?? 0,
                data?.sentiment_distribution?.negative ?? 0
            ],
            backgroundColor: ['#22c55e', '#eab308', '#ef4444'],
            hoverOffset: 6,
            borderWidth: 0,
        }]
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            {/* Header section with Branch Selector */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 tracking-tight flex items-center gap-2">
                        {user?.role === 'owner' ? '👑 Owner Admin Dashboard' : user?.role === 'branch_manager' ? '🏪 Manager Dashboard' : '💼 Sales Dashboard'}
                    </h1>
                    <p className="text-gray-500 text-xs mt-1">
                        Real-time analytical insights across retail operations · Auto-refreshes every 60s
                    </p>
                </div>

                {user?.role === 'owner' && (
                    <div className="flex items-center gap-3 bg-gray-50 px-3 py-2 rounded-xl border border-gray-200">
                        <span className="text-xs font-semibold text-gray-500 flex items-center gap-1">🏪 Filter Branch:</span>
                        <select value={selectedBranch} onChange={e => setSelectedBranch(e.target.value)}
                            className="bg-white border rounded-lg px-3 py-1 text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400">
                            <option value="">All Branches (Global)</option>
                            {branches.map(b => <option key={b.id} value={b.id}>{b.name.replace('ElectroStock - ', '')}</option>)}
                        </select>
                    </div>
                )}
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard icon="🏷️" label="Total Products" value={data?.total_products ?? 0} subtext="Active catalog items" color="border-blue-500" />
                <StatCard icon="💰" label="Total Stock Value" value={`Rs. ${Number(data?.stock_value ?? 0).toLocaleString()}`} subtext="Evaluated at wholesale cost" color="border-yellow-500" />
                <StatCard icon="📈" label="Today's Sales" value={`Rs. ${Number(data?.today_sales ?? 0).toLocaleString()}`} subtext={`${data?.today_transactions ?? 0} orders processed today`} color="border-green-500" />
                <StatCard icon="⚠️" label="Low Stock Alerts" value={data?.low_stock_count ?? 0} subtext="Items below minimum threshold" color="border-red-500" />
            </div>

            {/* Visual Analytics & Customer Satisfaction */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Branch comparison graph */}
                {user?.role === 'owner' && !selectedBranch ? (
                    <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100 lg:col-span-2 flex flex-col justify-between">
                        <div className="mb-4">
                            <h3 className="font-bold text-gray-800 text-sm tracking-wide">🏪 Sales Revenue by Branch</h3>
                            <p className="text-xs text-gray-400">Comparison of Blue Area vs Saddar Branch sales volume</p>
                        </div>
                        <div className="h-64 flex items-center justify-center">
                            <Bar data={branchSalesChartData} options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: { legend: { display: false } },
                                scales: { y: { beginAtZero: true } }
                            }} />
                        </div>
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100 lg:col-span-2 flex flex-col justify-between">
                        <div className="mb-4">
                            <h3 className="font-bold text-gray-800 text-sm tracking-wide">📦 Active Branch Status</h3>
                            <p className="text-xs text-gray-400">Quick action list and status indicators</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            {/* Low Stock Panel */}
                            <div className="bg-red-50 p-5 rounded-2xl border border-red-100 flex flex-col justify-between">
                                <div>
                                    <h4 className="text-red-800 font-bold text-sm">🔴 Low Stock Status</h4>
                                    <p className="text-xs text-red-600 mt-1">Immediate inventory actions required</p>
                                </div>
                                <div className="mt-4">
                                    <p className="text-3xl font-extrabold text-red-800">{data?.low_stock_count}</p>
                                    <Link to="/inventory" className="text-xs font-semibold text-red-600 underline hover:text-red-800 block mt-2">Open Inventory Manager →</Link>
                                </div>
                            </div>

                            {/* Today's Transactions Summary */}
                            <div className="bg-green-50 p-5 rounded-2xl border border-green-100 flex flex-col justify-between">
                                <div>
                                    <h4 className="text-green-800 font-bold text-sm">🟢 Transaction Summary</h4>
                                    <p className="text-xs text-green-600 mt-1">Receipt activity for today</p>
                                </div>
                                <div className="mt-4">
                                    <p className="text-3xl font-extrabold text-green-800">{data?.today_transactions}</p>
                                    <Link to="/sales" className="text-xs font-semibold text-green-600 underline hover:text-green-800 block mt-2">View Sales History →</Link>
                                </div>
                            </div>
                        </div>
                        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex justify-between items-center mt-4">
                            <span className="text-xs text-blue-800 font-medium">⚡ POS POS Register is ready to process sales</span>
                            <Link to="/pos" className="bg-blue-600 text-white font-semibold text-xs px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors">Start Selling POS</Link>
                        </div>
                    </div>
                )}

                {/* NLP Customer sentiment breakdown */}
                <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100 flex flex-col justify-between">
                    <div>
                        <h3 className="font-bold text-gray-800 text-sm tracking-wide">🤖 NLP Customer Sentiment</h3>
                        <p className="text-xs text-gray-400 mb-4">Sentiment classification of customer reviews</p>
                    </div>

                    <div className="flex flex-col items-center justify-center">
                        {data?.total_reviews > 0 ? (
                            <>
                                <div className="w-36 h-36 mb-4">
                                    <Doughnut data={reviewSentimentChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} />
                                </div>
                                <div className="text-center">
                                    <p className="text-3xl font-extrabold text-gray-800">⭐ {data?.average_rating} <span className="text-xs text-gray-400 font-normal">/ 5.0</span></p>
                                    <p className="text-xs text-gray-400 font-medium mt-1">Based on {data?.total_reviews} customer reviews</p>
                                </div>
                            </>
                        ) : (
                            <div className="text-center py-12 text-gray-400">
                                <span className="text-3xl">📝</span>
                                <p className="text-xs mt-2 font-medium">No reviews logged yet.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Top-Selling vs. Lowest-Performing Products */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Top Selling Products */}
                <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                        <div>
                            <h3 className="font-bold text-gray-800 text-sm tracking-wide">🏆 Top-Performing Products</h3>
                            <p className="text-xs text-gray-400">Products with highest volume sold</p>
                        </div>
                        <span className="bg-green-100 text-green-700 text-xs px-2.5 py-1 rounded-full font-bold">Best Sellers</span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead className="bg-gray-50 text-gray-400 uppercase font-semibold text-left">
                                <tr>
                                    <th className="px-4 py-2 rounded-l-lg">Product</th>
                                    <th className="px-4 py-2 text-right">Units Sold</th>
                                    <th className="px-4 py-2 text-right rounded-r-lg">Retail Price</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data?.top_products?.length > 0 ? (
                                    data.top_products.map((p, i) => (
                                        <tr key={i} className="border-b last:border-0 hover:bg-gray-50 transition-colors">
                                            <td className="px-4 py-3 font-semibold text-gray-700 flex items-center gap-2">
                                                <span className="text-blue-500 font-bold">{i + 1}.</span> {p.name}
                                            </td>
                                            <td className="px-4 py-3 text-right font-bold text-gray-800">{p.total_sold} units</td>
                                            <td className="px-4 py-3 text-right font-bold text-blue-600">Rs. {Number(p.price).toLocaleString()}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={3} className="text-center py-8 text-gray-400 font-medium">No sales recorded yet.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Lowest Performing Products */}
                <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                        <div>
                            <h3 className="font-bold text-gray-800 text-sm tracking-wide">⚠️ Lowest-Performing Products</h3>
                            <p className="text-xs text-gray-400">Slow-moving products with minimal sales volume</p>
                        </div>
                        <span className="bg-red-100 text-red-700 text-xs px-2.5 py-1 rounded-full font-bold">Slow Moving</span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead className="bg-gray-50 text-gray-400 uppercase font-semibold text-left">
                                <tr>
                                    <th className="px-4 py-2 rounded-l-lg">Product</th>
                                    <th className="px-4 py-2 text-right">Units Sold</th>
                                    <th className="px-4 py-2 text-right rounded-r-lg">Retail Price</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data?.lowest_products?.length > 0 ? (
                                    data.lowest_products.map((p, i) => (
                                        <tr key={i} className="border-b last:border-0 hover:bg-gray-50 transition-colors">
                                            <td className="px-4 py-3 font-semibold text-gray-700 flex items-center gap-2">
                                                <span className="text-red-500 font-bold">{i + 1}.</span> {p.name}
                                            </td>
                                            <td className="px-4 py-3 text-right font-bold text-gray-800">{p.total_sold} units</td>
                                            <td className="px-4 py-3 text-right font-bold text-blue-600">Rs. {Number(p.price).toLocaleString()}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={3} className="text-center py-8 text-gray-400 font-medium">No catalog products found.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Branch Performance table (Owner Only) */}
            {user?.role === 'owner' && data?.branch_performance && (
                <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
                    <h3 className="font-bold text-gray-800 text-sm tracking-wide mb-4">🏪 Branch-Wise Analytical Overview</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead className="bg-gray-50 text-gray-400 uppercase font-semibold text-left">
                                <tr>
                                    <th className="px-4 py-2 rounded-l-lg">Branch Store</th>
                                    <th className="px-4 py-2 text-right">Total Revenue</th>
                                    <th className="px-4 py-2 text-right">Unique Products</th>
                                    <th className="px-4 py-2 text-right rounded-r-lg">Low Stock Alerts</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.branch_performance.map((bp, i) => (
                                    <tr key={i} className="border-b last:border-0 hover:bg-gray-50 transition-colors">
                                        <td className="px-4 py-3 font-semibold text-gray-700 flex items-center gap-2">
                                            📍 {bp.branch.name}
                                        </td>
                                        <td className="px-4 py-3 text-right font-bold text-green-600">Rs. {Number(bp.sales).toLocaleString()}</td>
                                        <td className="px-4 py-3 text-right font-bold text-gray-800">{bp.products} items</td>
                                        <td className="px-4 py-3 text-right font-semibold">
                                            <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${bp.low_stock > 0 ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-green-50 text-green-600 border border-green-200'}`}>
                                                {bp.low_stock > 0 ? `${bp.low_stock} Alert${bp.low_stock !== 1 ? 's' : ''}` : 'Stock Secured'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Recent Sales History Activity */}
            {data?.recent_sales?.length > 0 && (
                <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                        <div>
                            <h3 className="font-bold text-gray-800 text-sm tracking-wide">🧾 Recent Transactions</h3>
                            <p className="text-xs text-gray-400">Latest completed receipts</p>
                        </div>
                        <Link to="/sales" className="text-xs font-semibold text-blue-600 hover:text-blue-800 underline">View All Sales →</Link>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead className="bg-gray-50 text-gray-400 uppercase font-semibold text-left">
                                <tr>
                                    <th className="px-4 py-2 rounded-l-lg">Receipt ID</th>
                                    <th className="px-4 py-2">Assigned Branch</th>
                                    <th className="px-4 py-2">Cashier Staff</th>
                                    <th className="px-4 py-2 text-right">Items</th>
                                    <th className="px-4 py-2 text-right rounded-r-lg">Grand Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.recent_sales.map((sale, i) => (
                                    <tr key={sale.id} className="border-b last:border-0 hover:bg-gray-50 transition-colors">
                                        <td className="px-4 py-3 font-mono font-bold text-gray-800">RCP-{String(sale.id).padStart(6, '0')}</td>
                                        <td className="px-4 py-3 font-semibold text-gray-600">{sale.branch?.name.replace('ElectroStock - ', '')}</td>
                                        <td className="px-4 py-3 text-gray-500">{sale.user?.name}</td>
                                        <td className="px-4 py-3 text-right font-semibold text-gray-600">{sale.items?.length ?? 0} item(s)</td>
                                        <td className="px-4 py-3 text-right font-extrabold text-green-600">Rs. {Number(sale.total_amount).toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

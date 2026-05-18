import React, { useEffect, useState } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useAuthStore } from '../hooks/useAuthStore';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler, Legend } from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler, Legend);

// ─── Shared Helpers ────────────────────────────────────────────────────────────
function PageHeader({ title, action }) {
    return (
        <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
            {action}
        </div>
    );
}

function Table({ headers, rows, emptyMsg = 'No records found.' }) {
    return (
        <div className="overflow-x-auto bg-white rounded-xl shadow">
            <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-500 text-left">
                    <tr>{headers.map((h, i) => <th key={i} className="px-4 py-3 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody>
                    {rows.length === 0
                        ? <tr><td colSpan={headers.length} className="text-center py-12 text-gray-400">{emptyMsg}</td></tr>
                        : rows}
                </tbody>
            </table>
        </div>
    );
}

function Badge({ status }) {
    const map = {
        completed:'bg-green-100 text-green-700', pending:'bg-yellow-100 text-yellow-700',
        approved:'bg-blue-100 text-blue-700',   rejected:'bg-red-100 text-red-700',
        received:'bg-green-100 text-green-700', sent:'bg-purple-100 text-purple-700',
        draft:'bg-gray-100 text-gray-700',      cancelled:'bg-red-100 text-red-700',
        returned:'bg-orange-100 text-orange-700',
    };
    return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${map[status]||'bg-gray-100 text-gray-600'}`}>{status}</span>;
}

// FIX #6: Inline field error component
function FieldError({ error }) {
    if (!error) return null;
    const msg = Array.isArray(error) ? error[0] : error;
    return <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><span>⚠</span>{msg}</p>;
}

// FIX #6: API error banner
function ApiError({ message, onClose }) {
    if (!message) return null;
    return (
        <div className="bg-red-50 border border-red-300 rounded-xl px-4 py-3 mb-4 flex items-start gap-2">
            <span className="text-red-500 text-lg">⚠️</span>
            <p className="text-red-700 text-sm flex-1">{message}</p>
            {onClose && <button onClick={onClose} className="text-red-400 hover:text-red-600 text-lg leading-none ml-2">×</button>}
        </div>
    );
}

// Generic input style
const inputCls = (err) =>
    `w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 transition-colors ${err ? 'border-red-400 bg-red-50 focus:ring-red-300' : 'border-gray-300 focus:ring-blue-400 focus:border-blue-400'}`;

// ─── PRODUCTS PAGE ─────────────────────────────────────────────────────────────
export function ProductsPage() {
    const { user }  = useAuthStore();
    const canEdit   = user?.role !== 'sales_staff';
    const [products, setProducts]     = useState([]);
    const [categories, setCategories] = useState([]);
    const [suppliers, setSuppliers]   = useState([]);
    const [search, setSearch]         = useState('');
    const [modal, setModal]           = useState(false);
    const [form, setForm]             = useState({});
    const [errors, setErrors]         = useState({});
    const [apiError, setApiError]     = useState('');
    const [saving, setSaving]         = useState(false);

    useEffect(() => {
        api.get('/categories').then(r => setCategories(r.data));
        api.get('/suppliers').then(r => setSuppliers(r.data));
    }, []);

    useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [search]);

    const load = () =>
        api.get('/products', { params: { search } })
           .then(r => setProducts(r.data.data || r.data));

    const openModal = (product = {}) => { setForm(product); setErrors({}); setApiError(''); setModal(true); };

    const handleSave = async () => {
        setErrors({}); setApiError(''); setSaving(true);
        try {
            if (form.id) await api.put(`/products/${form.id}`, form);
            else         await api.post('/products', form);
            toast.success(form.id ? 'Product updated!' : 'Product created!');
            setModal(false); load();
        } catch (err) {
            const data = err.response?.data;
            if (data?.errors) setErrors(data.errors);
            else setApiError(data?.message || 'Failed to save product. Please try again.');
        } finally { setSaving(false); }
    };

    const handleDelete = async (product) => {
        if (!confirm(`Deactivate "${product.name}"?`)) return;
        try {
            await api.delete(`/products/${product.id}`);
            toast.success('Product deactivated');
            load();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to deactivate.');
        }
    };

    const F = ({ label, name, type='text', placeholder, required }) => (
        <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
            <input type={type} value={form[name]||''} onChange={e => { setForm({...form,[name]:e.target.value}); setErrors({...errors,[name]:''}); }}
                placeholder={placeholder} className={inputCls(errors[name])} />
            <FieldError error={errors[name]} />
        </div>
    );

    return (
        <div className="p-6">
            <PageHeader title="🏷️ Product Catalog"
                action={canEdit && (
                    <button onClick={() => openModal()}
                        className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm hover:bg-blue-700 font-medium shadow">
                        + Add New Product
                    </button>
                )}
            />

            <div className="mb-4">
                <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="🔍 Search by name, SKU or brand..."
                    className="border rounded-xl px-4 py-2 w-full max-w-sm text-sm focus:ring-2 focus:ring-blue-400 focus:outline-none" />
            </div>

            <Table
                headers={['Product', 'SKU', 'Category', 'Brand', 'Price', 'Cost', ...(canEdit?['Actions']:[])]}
                rows={products.map(p => (
                    <tr key={p.id} className="border-t hover:bg-gray-50">
                        <td className="px-4 py-3">
                            <p className="font-medium">{p.name}</p>
                            <p className="text-xs text-gray-400 truncate max-w-xs">{p.description}</p>
                        </td>
                        <td className="px-4 py-3 text-gray-500 font-mono text-xs">{p.sku}</td>
                        <td className="px-4 py-3"><span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs">{p.category?.name}</span></td>
                        <td className="px-4 py-3 text-gray-500">{p.brand || '—'}</td>
                        <td className="px-4 py-3 font-semibold text-blue-600">Rs. {Number(p.price).toLocaleString()}</td>
                        <td className="px-4 py-3 text-gray-500">Rs. {Number(p.cost_price||0).toLocaleString()}</td>
                        {canEdit && (
                            <td className="px-4 py-3">
                                <div className="flex gap-2">
                                    <button onClick={() => openModal(p)} className="bg-blue-500 text-white px-3 py-1 rounded-lg text-xs hover:bg-blue-600">✏️ Edit</button>
                                    <button onClick={() => handleDelete(p)} className="bg-red-500 text-white px-3 py-1 rounded-lg text-xs hover:bg-red-600">🗑️</button>
                                </div>
                            </td>
                        )}
                    </tr>
                ))}
            />

            {/* FIX #4: Product Modal with validation */}
            {modal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-auto">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl my-4">
                        <div className="flex justify-between items-center mb-5">
                            <h2 className="text-lg font-bold">{form.id ? '✏️ Edit Product' : '➕ Add New Product'}</h2>
                            <button onClick={() => setModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
                        </div>

                        <ApiError message={apiError} onClose={() => setApiError('')} />

                        <div className="grid grid-cols-2 gap-3">
                            <div className="col-span-2"><F label="Product Name" name="name" placeholder="e.g. Samsung 55 4K TV" required /></div>
                            <F label="SKU / Barcode" name="sku" placeholder="e.g. SAM-TV-55" required />
                            <F label="Brand" name="brand" placeholder="e.g. Samsung" />
                            <F label="Model" name="model" placeholder="e.g. UA55AU8000" />

                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Category <span className="text-red-500">*</span></label>
                                <select value={form.category_id||''} onChange={e => { setForm({...form,category_id:e.target.value}); setErrors({...errors,category_id:''}); }}
                                    className={inputCls(errors.category_id)}>
                                    <option value="">-- Select Category --</option>
                                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                                <FieldError error={errors.category_id} />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Supplier</label>
                                <select value={form.supplier_id||''} onChange={e => setForm({...form,supplier_id:e.target.value})} className={inputCls()}>
                                    <option value="">-- Select Supplier --</option>
                                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Selling Price (Rs.) <span className="text-red-500">*</span></label>
                                <input type="number" value={form.price||''} onChange={e => { setForm({...form,price:e.target.value}); setErrors({...errors,price:''}); }}
                                    placeholder="0.00" min="0" className={inputCls(errors.price)} />
                                <FieldError error={errors.price} />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Cost Price (Rs.)</label>
                                <input type="number" value={form.cost_price||''} onChange={e => setForm({...form,cost_price:e.target.value})}
                                    placeholder="0.00" min="0" className={inputCls()} />
                            </div>

                            <div className="col-span-2">
                                <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                                <textarea value={form.description||''} onChange={e => setForm({...form,description:e.target.value})}
                                    placeholder="Brief product description..." rows={2} className={inputCls()} />
                            </div>
                        </div>

                        <div className="flex gap-3 mt-5 justify-end">
                            <button onClick={() => setModal(false)} className="border px-4 py-2 rounded-xl text-sm hover:bg-gray-50">Cancel</button>
                            <button onClick={handleSave} disabled={saving}
                                className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-medium disabled:opacity-50 hover:bg-blue-700 flex items-center gap-2">
                                {saving ? <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>Saving...</> : (form.id ? '💾 Update Product' : '✅ Add Product')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── INVENTORY PAGE ────────────────────────────────────────────────────────────
export function InventoryPage() {
    const { user }  = useAuthStore();
    const canEdit   = user?.role !== 'sales_staff';
    const [inventory, setInventory] = useState([]);
    const [branches, setBranches]   = useState([]);
    const [products, setProducts]   = useState([]);
    const [modal, setModal]         = useState(false);
    const [form, setForm]           = useState({ branch_id: user?.branch_id||'', product_id:'', quantity:1, min_stock:5, max_stock:100 });
    const [errors, setErrors]       = useState({});
    const [apiError, setApiError]   = useState('');
    const [saving, setSaving]       = useState(false);
    const [filterBranch, setFilterBranch] = useState(user?.branch_id||'');

    useEffect(() => {
        api.get('/branches').then(r => setBranches(r.data));
        api.get('/products').then(r => setProducts(r.data.data || r.data));
        load();
    }, []);

    const load = () =>
        api.get('/inventory', { params: { branch_id: filterBranch||undefined } })
           .then(r => setInventory(r.data.data || r.data));

    useEffect(() => { load(); }, [filterBranch]);

    const handleAddStock = async () => {
        setErrors({}); setApiError(''); setSaving(true);
        try {
            await api.post('/inventory/add-stock', form);
            toast.success('Stock added successfully!');
            setModal(false); load();
        } catch (err) {
            const data = err.response?.data;
            if (data?.errors) setErrors(data.errors);
            else setApiError(data?.message || 'Failed to add stock.');
        } finally { setSaving(false); }
    };

    return (
        <div className="p-6">
            <PageHeader title="📦 Inventory"
                action={canEdit && (
                    <button onClick={() => { setForm({ branch_id: user?.branch_id||'', product_id:'', quantity:1, min_stock:5, max_stock:100 }); setErrors({}); setApiError(''); setModal(true); }}
                        className="bg-green-600 text-white px-4 py-2 rounded-xl text-sm hover:bg-green-700 font-medium shadow">
                        + Add Stock
                    </button>
                )}
            />

            {/* Branch filter for owners */}
            {user?.role === 'owner' && (
                <div className="mb-4">
                    <select value={filterBranch} onChange={e => setFilterBranch(e.target.value)}
                        className="border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-400 focus:outline-none">
                        <option value="">All Branches</option>
                        {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                </div>
            )}

            <Table
                headers={['Product','Branch','Current Stock','Min','Max','Status']}
                rows={inventory.map(inv => (
                    <tr key={inv.id} className="border-t hover:bg-gray-50">
                        <td className="px-4 py-3">
                            <p className="font-medium">{inv.product?.name}</p>
                            <p className="text-xs text-gray-400">{inv.product?.sku}</p>
                        </td>
                        <td className="px-4 py-3 text-gray-500">{inv.branch?.name}</td>
                        <td className="px-4 py-3 font-bold text-xl">{inv.current_stock}</td>
                        <td className="px-4 py-3 text-gray-500">{inv.min_stock}</td>
                        <td className="px-4 py-3 text-gray-500">{inv.max_stock}</td>
                        <td className="px-4 py-3">
                            {inv.current_stock === 0
                                ? <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">❌ Out of Stock</span>
                                : inv.current_stock <= inv.min_stock
                                    ? <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">⚠️ Low Stock</span>
                                    : <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">✅ In Stock</span>
                            }
                        </td>
                    </tr>
                ))}
            />

            {modal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold">📦 Add Stock</h2>
                            <button onClick={() => setModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
                        </div>
                        <ApiError message={apiError} onClose={() => setApiError('')} />
                        <div className="space-y-3">
                            {user?.role === 'owner' && (
                                <div>
                                    <label className="text-xs font-medium text-gray-600 mb-1 block">Branch <span className="text-red-500">*</span></label>
                                    <select value={form.branch_id} onChange={e => { setForm({...form,branch_id:e.target.value}); setErrors({...errors,branch_id:''}); }}
                                        className={inputCls(errors.branch_id)}>
                                        <option value="">-- Select Branch --</option>
                                        {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                                    </select>
                                    <FieldError error={errors.branch_id} />
                                </div>
                            )}
                            <div>
                                <label className="text-xs font-medium text-gray-600 mb-1 block">Product <span className="text-red-500">*</span></label>
                                <select value={form.product_id} onChange={e => { setForm({...form,product_id:e.target.value}); setErrors({...errors,product_id:''}); }}
                                    className={inputCls(errors.product_id)}>
                                    <option value="">-- Select Product --</option>
                                    {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                                </select>
                                <FieldError error={errors.product_id} />
                            </div>
                            {[['quantity','Quantity to Add','1'],['min_stock','Minimum Stock Alert','0'],['max_stock','Maximum Stock','1']].map(([f,l,m]) => (
                                <div key={f}>
                                    <label className="text-xs font-medium text-gray-600 mb-1 block">{l} <span className="text-red-500">*</span></label>
                                    <input type="number" min={m} value={form[f]} onChange={e => { setForm({...form,[f]:e.target.value}); setErrors({...errors,[f]:''}); }}
                                        className={inputCls(errors[f])} />
                                    <FieldError error={errors[f]} />
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-3 mt-5 justify-end">
                            <button onClick={() => setModal(false)} className="border px-4 py-2 rounded-xl text-sm">Cancel</button>
                            <button onClick={handleAddStock} disabled={saving}
                                className="bg-green-600 text-white px-5 py-2 rounded-xl text-sm font-medium disabled:opacity-50 hover:bg-green-700">
                                {saving ? 'Adding...' : '✅ Add Stock'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── SALES PAGE ────────────────────────────────────────────────────────────────
export function SalesPage() {
    const { user } = useAuthStore();
    const [sales, setSales] = useState([]);
    const [branches, setBranches] = useState([]);
    const [filterBranch, setFilterBranch] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user?.role === 'owner') {
            api.get('/branches').then(r => setBranches(r.data)).catch(console.error);
        }
    }, [user]);

    useEffect(() => {
        setLoading(true);
        api.get('/sales', { params: { branch_id: filterBranch || undefined } })
           .then(r => setSales(r.data.data || r.data))
           .catch(console.error)
           .finally(() => setLoading(false));
    }, [filterBranch]);

    return (
        <div className="p-6">
            <PageHeader title="📋 Sales History" />

            {/* Branch dropdown filter for owner */}
            {user?.role === 'owner' && (
                <div className="mb-6 bg-white p-4 rounded-xl border flex items-center gap-3 shadow-sm max-w-sm">
                    <span className="text-xs font-semibold text-gray-500 flex items-center gap-1">🏪 Filter Branch Sales:</span>
                    <select value={filterBranch} onChange={e => setFilterBranch(e.target.value)}
                        className="bg-gray-50 border rounded-lg px-3 py-1.5 text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400">
                        <option value="">All Branches</option>
                        {branches.map(b => (
                            <option key={b.id} value={b.id}>{b.name.replace('ElectroStock - ', '')}</option>
                        ))}
                    </select>
                </div>
            )}

            {loading ? <p className="text-gray-400 text-center py-10">Loading sales history...</p> : (
                <Table
                    headers={['Receipt #','Branch','Staff','Customer','Items','Total','Payment','Status','Date']}
                    emptyMsg="No sales yet. Process your first sale from the POS screen."
                    rows={sales.map(s => (
                        <tr key={s.id} className="border-t hover:bg-gray-50">
                            <td className="px-4 py-3 font-mono text-xs font-bold">RCP-{String(s.id).padStart(6,'0')}</td>
                            <td className="px-4 py-3 text-sm">{s.branch?.name.replace('ElectroStock - ', '')}</td>
                            <td className="px-4 py-3 text-gray-500 text-sm">{s.user?.name}</td>
                            <td className="px-4 py-3 text-gray-500 text-sm">{s.customer?.name || 'Walk-in'}</td>
                            <td className="px-4 py-3 text-center">{s.items?.length || '—'}</td>
                            <td className="px-4 py-3 font-bold text-green-600">Rs. {Number(s.total_amount).toLocaleString()}</td>
                            <td className="px-4 py-3 capitalize text-sm">{s.payment_method?.replace('_',' ')}</td>
                            <td className="px-4 py-3"><Badge status={s.status} /></td>
                            <td className="px-4 py-3 text-xs text-gray-400">{new Date(s.created_at).toLocaleDateString()}</td>
                        </tr>
                    ))}
                />
            )}
        </div>
    );
}

// ─── BRANCHES PAGE ─────────────────────────────────────────────────────────────
export function BranchesPage() {
    const { user }  = useAuthStore();
    const [branches, setBranches] = useState([]);
    const [modal, setModal]       = useState(false);
    const [form, setForm]         = useState({});
    const [errors, setErrors]     = useState({});
    const [apiError, setApiError] = useState('');

    useEffect(() => { load(); }, []);
    const load = () => api.get('/branches').then(r => setBranches(r.data));

    const handleSave = async () => {
        setErrors({}); setApiError('');
        try {
            if (form.id) await api.put(`/branches/${form.id}`, form);
            else         await api.post('/branches', form);
            toast.success('Branch saved!'); setModal(false); load();
        } catch (err) {
            const data = err.response?.data;
            if (data?.errors) setErrors(data.errors);
            else setApiError(data?.message || 'Failed to save branch.');
        }
    };

    return (
        <div className="p-6">
            <PageHeader title="🏪 Branch Management"
                action={user?.role === 'owner' && (
                    <button onClick={() => { setForm({}); setErrors({}); setApiError(''); setModal(true); }}
                        className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm hover:bg-blue-700 font-medium shadow">
                        + Add Branch
                    </button>
                )}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {branches.map(b => (
                    <div key={b.id} className="bg-white rounded-xl shadow p-5 border hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start mb-3">
                            <h3 className="font-bold text-gray-800 text-lg">{b.name}</h3>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${b.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                {b.is_active ? 'Active' : 'Inactive'}
                            </span>
                        </div>
                        <p className="text-sm text-gray-500 flex items-center gap-1 mb-1"><span>📍</span>{b.address || 'No address set'}</p>
                        <p className="text-sm text-gray-500 flex items-center gap-1 mb-3"><span>📞</span>{b.phone || 'No phone set'}</p>
                        <p className="text-xs text-gray-400">👥 {b.users?.length || 0} staff members</p>
                        {user?.role === 'owner' && (
                            <button onClick={() => { setForm(b); setErrors({}); setApiError(''); setModal(true); }}
                                className="mt-3 text-blue-600 text-sm hover:underline font-medium">
                                ✏️ Edit Branch
                            </button>
                        )}
                    </div>
                ))}
                {branches.length === 0 && (
                    <div className="col-span-3 text-center py-12 text-gray-400">
                        <div className="text-5xl mb-2">🏪</div>
                        <p>No branches yet. Add your first branch.</p>
                    </div>
                )}
            </div>

            {modal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold">{form.id ? 'Edit Branch' : 'Add New Branch'}</h2>
                            <button onClick={() => setModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
                        </div>
                        <ApiError message={apiError} onClose={() => setApiError('')} />
                        <div className="space-y-3">
                            {[['name','Branch Name','e.g. Main Store - Electronics',true],['address','Address','Shop 1, Main Market, Wah Cantt'],['phone','Phone Number','0300-1234567']].map(([f,l,p,req]) => (
                                <div key={f}>
                                    <label className="block text-xs font-medium text-gray-600 mb-1">{l}{req && <span className="text-red-500 ml-0.5">*</span>}</label>
                                    <input value={form[f]||''} onChange={e => { setForm({...form,[f]:e.target.value}); setErrors({...errors,[f]:''}); }}
                                        placeholder={p} className={inputCls(errors[f])} />
                                    <FieldError error={errors[f]} />
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-3 mt-5 justify-end">
                            <button onClick={() => setModal(false)} className="border px-4 py-2 rounded-xl text-sm">Cancel</button>
                            <button onClick={handleSave} className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-medium hover:bg-blue-700">
                                {form.id ? '💾 Update' : '✅ Add Branch'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── SUPPLIERS PAGE ────────────────────────────────────────────────────────────
export function SuppliersPage() {
    const { user }  = useAuthStore();
    const canEdit   = user?.role !== 'sales_staff';
    const [suppliers, setSuppliers] = useState([]);
    const [modal, setModal]         = useState(false);
    const [form, setForm]           = useState({});
    const [errors, setErrors]       = useState({});
    const [apiError, setApiError]   = useState('');

    useEffect(() => { load(); }, []);
    const load = () => api.get('/suppliers').then(r => setSuppliers(r.data));

    const handleSave = async () => {
        setErrors({}); setApiError('');
        try {
            if (form.id) await api.put(`/suppliers/${form.id}`, form);
            else         await api.post('/suppliers', form);
            toast.success('Supplier saved!'); setModal(false); load();
        } catch (err) {
            const data = err.response?.data;
            if (data?.errors) setErrors(data.errors);
            else setApiError(data?.message || 'Failed to save supplier.');
        }
    };

    return (
        <div className="p-6">
            <PageHeader title="🏭 Suppliers"
                action={canEdit && (
                    <button onClick={() => { setForm({}); setErrors({}); setApiError(''); setModal(true); }}
                        className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm hover:bg-blue-700 font-medium shadow">
                        + Add Supplier
                    </button>
                )}
            />
            <Table
                headers={['Name','Contact','Email','Phone','Status',...(canEdit?['Actions']:[])]}
                emptyMsg="No suppliers added yet."
                rows={suppliers.map(s => (
                    <tr key={s.id} className="border-t hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">{s.name}</td>
                        <td className="px-4 py-3 text-gray-500">{s.contact||'—'}</td>
                        <td className="px-4 py-3 text-gray-500">{s.email||'—'}</td>
                        <td className="px-4 py-3 text-gray-500">{s.phone||'—'}</td>
                        <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${s.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                {s.is_active ? 'Active' : 'Inactive'}
                            </span>
                        </td>
                        {canEdit && (
                            <td className="px-4 py-3">
                                <button onClick={() => { setForm(s); setErrors({}); setApiError(''); setModal(true); }}
                                    className="text-blue-600 text-xs hover:underline font-medium">✏️ Edit</button>
                            </td>
                        )}
                    </tr>
                ))}
            />

            {modal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold">{form.id ? 'Edit Supplier' : 'Add Supplier'}</h2>
                            <button onClick={() => setModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
                        </div>
                        <ApiError message={apiError} onClose={() => setApiError('')} />
                        <div className="grid grid-cols-2 gap-3">
                            {[['name','Company Name','e.g. Samsung Pakistan',true,'col-span-2'],
                              ['contact','Contact Person','Ali Khan'],['email','Email','ali@company.com'],
                              ['phone','Phone','021-1234567'],['address','Address','Karachi',false,'col-span-2']].map(([f,l,p,req,span]) => (
                                <div key={f} className={span||''}>
                                    <label className="block text-xs font-medium text-gray-600 mb-1">{l}{req && <span className="text-red-500 ml-0.5">*</span>}</label>
                                    <input value={form[f]||''} onChange={e => { setForm({...form,[f]:e.target.value}); setErrors({...errors,[f]:''}); }}
                                        placeholder={p} className={inputCls(errors[f])} />
                                    <FieldError error={errors[f]} />
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-3 mt-5 justify-end">
                            <button onClick={() => setModal(false)} className="border px-4 py-2 rounded-xl text-sm">Cancel</button>
                            <button onClick={handleSave} className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-medium hover:bg-blue-700">
                                {form.id ? '💾 Update' : '✅ Add Supplier'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── PURCHASE ORDERS PAGE ──────────────────────────────────────────────────────
export function PurchaseOrdersPage() {
    const { user }  = useAuthStore();
    const canCreate = user?.role !== 'sales_staff';
    const [orders, setOrders]       = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [branches, setBranches]   = useState([]);
    const [products, setProducts]   = useState([]);
    const [modal, setModal]         = useState(false);
    const [form, setForm]           = useState({ branch_id: user?.branch_id||'', supplier_id:'', items:[{ product_id:'', quantity:1, unit_cost:0 }] });
    const [errors, setErrors]       = useState({});
    const [apiError, setApiError]   = useState('');

    useEffect(() => {
        api.get('/purchase-orders').then(r => setOrders(r.data.data||r.data));
        api.get('/suppliers').then(r => setSuppliers(r.data));
        api.get('/branches').then(r => setBranches(r.data));
        api.get('/products').then(r => setProducts(r.data.data||r.data));
    }, []);

    const load = () => api.get('/purchase-orders').then(r => setOrders(r.data.data||r.data));

    const addItem = () => setForm({...form, items:[...form.items, {product_id:'',quantity:1,unit_cost:0}]});
    const removeItem = (i) => setForm({...form, items: form.items.filter((_,idx)=>idx!==i)});
    const updateItem = (i, field, value) => setForm({...form, items: form.items.map((item,idx) => idx===i ? {...item,[field]:value} : item)});
    const poTotal = form.items?.reduce((s,i) => s + (Number(i.unit_cost||0) * Number(i.quantity||0)), 0) || 0;

    const handleSave = async () => {
        setErrors({}); setApiError('');
        try {
            await api.post('/purchase-orders', form);
            toast.success('Purchase order created!'); setModal(false); load();
        } catch (err) {
            const data = err.response?.data;
            if (data?.errors) setErrors(data.errors);
            else setApiError(data?.message || 'Failed to create purchase order.');
        }
    };

    const updateStatus = async (id, status) => {
        try {
            await api.put(`/purchase-orders/${id}/status`, {status});
            toast.success('Status updated'); load();
        } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    };

    return (
        <div className="p-6">
            <PageHeader title="📃 Purchase Orders"
                action={canCreate && (
                    <button onClick={() => { setForm({ branch_id: user?.branch_id||'', supplier_id:'', items:[{product_id:'',quantity:1,unit_cost:0}] }); setErrors({}); setApiError(''); setModal(true); }}
                        className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm hover:bg-blue-700 font-medium shadow">
                        + New Purchase Order
                    </button>
                )}
            />
            <Table
                headers={['PO Number','Branch','Supplier','Total Cost','Status','Expected Delivery','Actions']}
                emptyMsg="No purchase orders yet."
                rows={orders.map(o => (
                    <tr key={o.id} className="border-t hover:bg-gray-50">
                        <td className="px-4 py-3 font-mono text-xs font-bold">{o.po_number}</td>
                        <td className="px-4 py-3 text-sm">{o.branch?.name}</td>
                        <td className="px-4 py-3 text-sm">{o.supplier?.name}</td>
                        <td className="px-4 py-3 font-semibold text-blue-600">Rs. {Number(o.total_cost).toLocaleString()}</td>
                        <td className="px-4 py-3"><Badge status={o.status} /></td>
                        <td className="px-4 py-3 text-xs text-gray-400">{o.expected_delivery||'Not set'}</td>
                        <td className="px-4 py-3 flex gap-1 flex-wrap">
                            {canCreate && o.status==='draft'     && <button onClick={()=>updateStatus(o.id,'sent')}      className="bg-blue-500 text-white px-2 py-1 rounded text-xs hover:bg-blue-600">📤 Send</button>}
                            {canCreate && o.status==='sent'      && <button onClick={()=>updateStatus(o.id,'confirmed')} className="bg-green-500 text-white px-2 py-1 rounded text-xs hover:bg-green-600">✅ Confirm</button>}
                            {canCreate && o.status==='confirmed' && <button onClick={()=>updateStatus(o.id,'received')} className="bg-purple-500 text-white px-2 py-1 rounded text-xs hover:bg-purple-600">📦 Receive</button>}
                        </td>
                    </tr>
                ))}
            />

            {modal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-auto">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-2xl shadow-2xl my-4">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold">📃 New Purchase Order</h2>
                            <button onClick={() => setModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
                        </div>
                        <ApiError message={apiError} onClose={() => setApiError('')} />
                        <div className="grid grid-cols-2 gap-3 mb-4">
                            {user?.role === 'owner' && (
                                <div>
                                    <label className="text-xs font-medium text-gray-600 mb-1 block">Branch <span className="text-red-500">*</span></label>
                                    <select value={form.branch_id} onChange={e => { setForm({...form,branch_id:e.target.value}); setErrors({...errors,branch_id:''}); }}
                                        className={inputCls(errors.branch_id)}>
                                        <option value="">-- Select Branch --</option>
                                        {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                                    </select>
                                    <FieldError error={errors.branch_id} />
                                </div>
                            )}
                            <div>
                                <label className="text-xs font-medium text-gray-600 mb-1 block">Supplier <span className="text-red-500">*</span></label>
                                <select value={form.supplier_id} onChange={e => { setForm({...form,supplier_id:e.target.value}); setErrors({...errors,supplier_id:''}); }}
                                    className={inputCls(errors.supplier_id)}>
                                    <option value="">-- Select Supplier --</option>
                                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                                <FieldError error={errors.supplier_id} />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-600 mb-1 block">Expected Delivery</label>
                                <input type="date" value={form.expected_delivery||''} onChange={e => setForm({...form,expected_delivery:e.target.value})} className={inputCls()} />
                            </div>
                        </div>

                        <div className="mb-3">
                            <div className="flex justify-between items-center mb-2">
                                <label className="text-xs font-medium text-gray-600">Order Items <span className="text-red-500">*</span></label>
                                <button onClick={addItem} className="text-blue-600 text-xs hover:underline">+ Add Item</button>
                            </div>
                            <div className="space-y-2">
                                {form.items.map((item, i) => (
                                    <div key={i} className="grid grid-cols-12 gap-2 items-center bg-gray-50 rounded-xl p-2">
                                        <div className="col-span-5">
                                            <select value={item.product_id} onChange={e => updateItem(i,'product_id',e.target.value)} className="w-full border rounded-lg px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-400 focus:outline-none">
                                                <option value="">Select product...</option>
                                                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                            </select>
                                        </div>
                                        <div className="col-span-2">
                                            <input type="number" min="1" value={item.quantity} onChange={e => updateItem(i,'quantity',e.target.value)}
                                                placeholder="Qty" className="w-full border rounded-lg px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-400 focus:outline-none" />
                                        </div>
                                        <div className="col-span-3">
                                            <input type="number" min="0" value={item.unit_cost} onChange={e => updateItem(i,'unit_cost',e.target.value)}
                                                placeholder="Unit Cost" className="w-full border rounded-lg px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-400 focus:outline-none" />
                                        </div>
                                        <div className="col-span-1 text-xs text-gray-500 font-medium">
                                            Rs.{(Number(item.unit_cost||0)*Number(item.quantity||0)).toLocaleString()}
                                        </div>
                                        <div className="col-span-1 text-center">
                                            {form.items.length > 1 && <button onClick={() => removeItem(i)} className="text-red-400 hover:text-red-600 text-lg leading-none">×</button>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-end mt-2 text-sm font-bold text-blue-700">
                                Total: Rs. {poTotal.toLocaleString()}
                            </div>
                        </div>

                        <div className="flex gap-3 justify-end">
                            <button onClick={() => setModal(false)} className="border px-4 py-2 rounded-xl text-sm">Cancel</button>
                            <button onClick={handleSave} className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-medium hover:bg-blue-700">
                                ✅ Create Purchase Order
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── STOCK TRANSFERS PAGE ──────────────────────────────────────────────────────
export function StockTransferPage() {
    const { user }  = useAuthStore();
    const canCreate = user?.role !== 'sales_staff';
    const [transfers, setTransfers] = useState([]);
    const [branches, setBranches]   = useState([]);
    const [products, setProducts]   = useState([]);
    const [modal, setModal]         = useState(false);
    const [form, setForm]           = useState({ from_branch_id: user?.branch_id||'', to_branch_id:'', product_id:'', quantity:1 });
    const [errors, setErrors]       = useState({});
    const [apiError, setApiError]   = useState('');

    useEffect(() => {
        load();
        api.get('/branches').then(r => setBranches(r.data));
        api.get('/products').then(r => setProducts(r.data.data||r.data));
    }, []);

    const load = () => api.get('/stock-transfers').then(r => setTransfers(r.data.data||r.data));

    const action = async (id, act) => {
        try { await api.put(`/stock-transfers/${id}/${act}`); toast.success(`Transfer ${act}d`); load(); }
        catch (err) { toast.error(err.response?.data?.message || 'Action failed'); }
    };

    const handleCreate = async () => {
        setErrors({}); setApiError('');
        try { await api.post('/stock-transfers', form); toast.success('Transfer request submitted!'); setModal(false); load(); }
        catch (err) {
            const data = err.response?.data;
            if (data?.errors) setErrors(data.errors);
            else setApiError(data?.message || 'Failed to create transfer.');
        }
    };

    return (
        <div className="p-6">
            <PageHeader title="🔄 Stock Transfers"
                action={canCreate && (
                    <button onClick={() => { setForm({ from_branch_id: user?.branch_id||'', to_branch_id:'', product_id:'', quantity:1 }); setErrors({}); setApiError(''); setModal(true); }}
                        className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm hover:bg-blue-700 font-medium shadow">
                        + Request Transfer
                    </button>
                )}
            />
            <Table
                headers={['From Branch','To Branch','Product','Qty','Requested By','Status','Actions']}
                emptyMsg="No stock transfers yet."
                rows={transfers.map(t => (
                    <tr key={t.id} className="border-t hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm">{t.from_branch?.name}</td>
                        <td className="px-4 py-3 text-sm">{t.to_branch?.name}</td>
                        <td className="px-4 py-3 font-medium text-sm">{t.product?.name}</td>
                        <td className="px-4 py-3 font-bold text-center">{t.quantity}</td>
                        <td className="px-4 py-3 text-gray-500 text-sm">{t.requested_by?.name}</td>
                        <td className="px-4 py-3"><Badge status={t.status} /></td>
                        <td className="px-4 py-3 flex gap-1">
                            {t.status==='pending' && user?.role!=='sales_staff' && <>
                                <button onClick={()=>action(t.id,'approve')} className="bg-green-500 text-white px-2 py-1 rounded text-xs hover:bg-green-600">✅ Approve</button>
                                <button onClick={()=>action(t.id,'reject')}  className="bg-red-500 text-white px-2 py-1 rounded text-xs hover:bg-red-600">❌ Reject</button>
                            </>}
                            {t.status==='approved' && <button onClick={()=>action(t.id,'complete')} className="bg-blue-500 text-white px-2 py-1 rounded text-xs hover:bg-blue-600">📦 Complete</button>}
                        </td>
                    </tr>
                ))}
            />

            {modal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold">🔄 Request Stock Transfer</h2>
                            <button onClick={() => setModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
                        </div>
                        <ApiError message={apiError} onClose={() => setApiError('')} />
                        <div className="space-y-3">
                            {[['from_branch_id','From Branch'],['to_branch_id','To Branch']].map(([f,l]) => (
                                <div key={f}>
                                    <label className="block text-xs font-medium text-gray-600 mb-1">{l} <span className="text-red-500">*</span></label>
                                    <select value={form[f]} onChange={e => { setForm({...form,[f]:e.target.value}); setErrors({...errors,[f]:''}); }} className={inputCls(errors[f])}>
                                        <option value="">-- Select Branch --</option>
                                        {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                                    </select>
                                    <FieldError error={errors[f]} />
                                </div>
                            ))}
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Product <span className="text-red-500">*</span></label>
                                <select value={form.product_id} onChange={e => { setForm({...form,product_id:e.target.value}); setErrors({...errors,product_id:''}); }} className={inputCls(errors.product_id)}>
                                    <option value="">-- Select Product --</option>
                                    {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                                </select>
                                <FieldError error={errors.product_id} />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Quantity <span className="text-red-500">*</span></label>
                                <input type="number" min="1" value={form.quantity} onChange={e => { setForm({...form,quantity:e.target.value}); setErrors({...errors,quantity:''}); }} className={inputCls(errors.quantity)} />
                                <FieldError error={errors.quantity} />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
                                <textarea value={form.notes||''} onChange={e => setForm({...form,notes:e.target.value})} rows={2} className={inputCls()} placeholder="Reason for transfer..." />
                            </div>
                        </div>
                        <div className="flex gap-3 mt-5 justify-end">
                            <button onClick={() => setModal(false)} className="border px-4 py-2 rounded-xl text-sm">Cancel</button>
                            <button onClick={handleCreate} className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-medium hover:bg-blue-700">
                                📤 Submit Request
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── ANALYTICS PAGE ────────────────────────────────────────────────────────────
// ─── ANALYTICS PAGE ────────────────────────────────────────────────────────────
export function AnalyticsPage() {
    const [insights, setInsights] = useState(null);
    const [forecast, setForecast] = useState(null);
    const [crossSell, setCrossSell] = useState(null);
    const [loading, setLoading]   = useState(true);
    const [selectedForecastIndex, setSelectedForecastIndex] = useState(0);

    useEffect(() => {
        Promise.all([
            api.get('/ai/performance-insights').then(r => setInsights(r.data)).catch(()=>{}),
            api.get('/ai/demand-forecast').then(r => setForecast(r.data)).catch(()=>{}),
            api.get('/ai/cross-sell').then(r => setCrossSell(r.data)).catch(()=>{}),
        ]).finally(() => setLoading(false));
    }, []);

    if (loading) return <div className="p-8 text-center text-gray-400">🤖 Loading AI analytics...</div>;

    return (
        <div className="p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 tracking-tight">🤖 AI Analytics & Business Intelligence</h1>
                    <p className="text-gray-500 text-xs mt-1">Live data aggregates processed through predictive AI and Natural Language Processing models</p>
                </div>
            </div>

            {(() => {
                const topForecast = forecast?.data?.[selectedForecastIndex];
                if (!topForecast?.daily_forecast) return null;
                
                const chartData = {
                    labels: Array.from({length: 30}, (_, i) => {
                        const d = new Date();
                        d.setDate(d.getDate() + i);
                        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                    }),
                    datasets: [{
                        label: `${topForecast.product_name} Projected Demand`,
                        data: topForecast.daily_forecast,
                        borderColor: '#3498db',
                        backgroundColor: 'rgba(52, 152, 219, 0.1)',
                        fill: true,
                        tension: 0.4
                    }]
                };

                return (
                    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-4">
                            <div className="flex items-center gap-2">
                                <span className="text-2xl text-slate-800">🗄️</span>
                                <div>
                                    <h2 className="font-bold text-gray-800 text-sm">30-Day Demand Projection</h2>
                                    <p className="text-gray-500 text-xxs flex items-center gap-1"><span>✏️</span> Live Analysis</p>
                                </div>
                            </div>
                            <select 
                                value={selectedForecastIndex} 
                                onChange={e => setSelectedForecastIndex(Number(e.target.value))}
                                className="border rounded-xl px-3 py-1.5 text-xs focus:ring-2 focus:ring-blue-400 focus:outline-none max-w-xs truncate bg-white cursor-pointer"
                            >
                                {forecast.data.map((f, i) => f.daily_forecast && (
                                    <option key={i} value={i}>{f.product_name} ({f.branch_name})</option>
                                ))}
                            </select>
                        </div>
                        {topForecast.daily_forecast.some(v => v < 0) && (
                            <p className="text-gray-500 text-xs mt-1 mb-2">Insufficient analytical data for projection.</p>
                        )}
                        <div className="h-64 w-full mt-4">
                            <Line data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />
                        </div>
                    </div>
                );
            })()}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                    <h2 className="font-bold text-gray-700 mb-4 flex items-center gap-1.5 text-sm">🏆 Top Selling Products</h2>
                    {insights?.top_products?.length > 0
                        ? <table className="w-full text-xs"><thead><tr className="text-gray-400 uppercase tracking-wider font-bold border-b pb-2"><th className="pb-2 text-left">Product</th><th className="pb-2 text-right">Units Sold</th><th className="pb-2 text-right">Total Revenue</th></tr></thead>
                            <tbody>{insights.top_products.map((p,i) => <tr key={i} className="border-b last:border-0 hover:bg-gray-50 transition-colors"><td className="py-3 font-semibold text-gray-700">{p.name}</td><td className="py-3 text-right font-medium">{p.units_sold} units</td><td className="py-3 text-right text-green-600 font-extrabold">Rs. {Number(p.revenue).toLocaleString()}</td></tr>)}</tbody></table>
                        : <p className="text-gray-400 text-xs">No sales data yet. Process some sales to see insights.</p>}
                </div>
                
                <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                    <h2 className="font-bold text-gray-700 mb-4 flex items-center gap-1.5 text-sm">🐢 Slow-Moving Items</h2>
                    {insights?.slow_moving?.length > 0
                        ? <table className="w-full text-xs"><thead><tr className="text-gray-400 uppercase tracking-wider font-bold border-b pb-2"><th className="pb-2 text-left">Product</th><th className="pb-2 text-right">Warehouse Stock</th></tr></thead>
                            <tbody>{insights.slow_moving.map((p,i) => <tr key={i} className="border-b last:border-0 hover:bg-gray-50 transition-colors"><td className="py-3 font-semibold text-gray-700">{p.name}</td><td className="py-3 text-right text-orange-500 font-extrabold">{p.current_stock} units remaining</td></tr>)}</tbody></table>
                        : <p className="text-green-600 text-xs font-semibold">✅ No slow-moving items detected!</p>}
                </div>

                <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                    <h2 className="font-bold text-gray-700 mb-4 flex items-center gap-1.5 text-sm">📈 Demand Forecast (30 days)</h2>
                    {forecast?.data?.length > 0
                        ? <table className="w-full text-xs"><thead><tr className="text-gray-400 uppercase tracking-wider font-bold border-b pb-2"><th className="pb-2 text-left">Product</th><th className="pb-2 text-right">Predicted Demand</th><th className="pb-2 text-right">Confidence Level</th></tr></thead>
                            <tbody>{forecast.data.slice(0,8).map((f,i) => <tr key={i} className="border-b last:border-0 hover:bg-gray-50 transition-colors"><td className="py-3 font-semibold text-gray-700">{f.product_name}</td><td className="py-3 text-right font-extrabold text-gray-800">{f.forecast_30_days} units</td><td className="py-3 text-right text-blue-500 font-bold">{(f.confidence*100).toFixed(0)}% accuracy</td></tr>)}</tbody></table>
                        : <p className="text-gray-400 text-xs">Process some sales to generate forecasts.</p>}
                </div>

                <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                    <h2 className="font-bold text-gray-700 mb-4 flex items-center gap-1.5 text-sm">🔗 Cross-Sell Associations (Apriori Model)</h2>
                    {crossSell?.associations?.length > 0
                        ? <div className="space-y-3">{crossSell.associations.slice(0,5).map((a,i) => (
                            <div key={i} className="flex items-center gap-2 text-xs bg-blue-50/50 rounded-xl p-3 border border-blue-100">
                                <span className="font-bold text-gray-700 truncate">{a.product_1_name}</span>
                                <span className="text-gray-400 shrink-0 font-bold">⇄</span>
                                <span className="font-bold text-gray-700 truncate">{a.product_2_name}</span>
                                <span className="ml-auto bg-blue-100 text-blue-800 font-black px-2.5 py-1 rounded-lg text-xxs shrink-0">{a.frequency} Co-purchases</span>
                            </div>))}
                          </div>
                        : <p className="text-gray-400 text-xs">Process more sales to discover product associations.</p>}
                </div>
            </div>



        </div>
    );
}

// ─── NOTIFICATIONS PAGE ────────────────────────────────────────────────────────
export function NotificationsPage() {
    const [notifications, setNotifications] = useState([]);
    useEffect(() => { load(); }, []);
    const load = () => api.get('/notifications').then(r => setNotifications(r.data.data||r.data));
    const markRead = async (id) => { await api.put(`/notifications/${id}/read`); load(); };
    const markAll  = async ()  => { await api.put('/notifications/read-all'); load(); toast.success('All marked as read'); };
    const icons = { low_stock:'⚠️', purchase_order:'📃', transfer:'🔄', system:'ℹ️', sale_target:'🎯' };
    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-800">🔔 Notifications</h1>
                {notifications.some(n => !n.is_read) && <button onClick={markAll} className="text-blue-600 text-sm hover:underline font-medium">Mark all as read</button>}
            </div>
            <div className="space-y-2 max-w-2xl">
                {notifications.length === 0
                    ? <div className="bg-white rounded-xl shadow p-10 text-center text-gray-400"><div className="text-4xl mb-2">🔔</div><p>No notifications</p></div>
                    : notifications.map(n => (
                        <div key={n.id} onClick={() => !n.is_read && markRead(n.id)}
                            className={`bg-white rounded-xl shadow p-4 flex items-start gap-3 cursor-pointer hover:shadow-md transition-shadow ${!n.is_read ? 'border-l-4 border-blue-500' : 'opacity-75'}`}>
                            <span className="text-xl shrink-0">{icons[n.type]||'🔔'}</span>
                            <div className="flex-1 min-w-0">
                                <p className={`text-sm ${n.is_read ? 'text-gray-500' : 'text-gray-800 font-medium'}`}>{n.message}</p>
                                <p className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</p>
                            </div>
                            {!n.is_read && <span className="w-2.5 h-2.5 bg-blue-500 rounded-full shrink-0 mt-1.5"></span>}
                        </div>
                    ))
                }
            </div>
        </div>
    );
}

// ─── REPORTS PAGE ─────────────────────────────────────────────────────────────
import { Bar as ReportsBar } from 'react-chartjs-2';

export function ReportsPage() {
    const [salesReport, setSalesReport] = useState(null);
    const [invReport, setInvReport]     = useState(null);
    const [tab, setTab]                 = useState('sales');
    const [loading, setLoading]         = useState(true);

    // Dynamic lists for comparison
    const [branches, setBranches] = useState([]);
    const [products, setProducts] = useState([]);

    // Subtabs for comparative analysis
    const [compareType, setCompareType] = useState('branch');

    // Branch Comparison States
    const [branchA, setBranchA] = useState('');
    const [branchB, setBranchB] = useState('');
    const [branchDataA, setBranchDataA] = useState(null);
    const [branchDataB, setBranchDataB] = useState(null);

    // Product Comparison States
    const [productA, setProductA] = useState('');
    const [productB, setProductB] = useState('');
    const [prodDataA, setProdDataA] = useState(null);
    const [prodDataB, setProdDataB] = useState(null);
    const [prodReviewsA, setProdReviewsA] = useState([]);
    const [prodReviewsB, setProdReviewsB] = useState([]);
    const [globalProdStats, setGlobalProdStats] = useState([]);

    // Reviews Center States
    const [allFeedback, setAllFeedback] = useState([]);

    // Initialize all basic reports
    useEffect(() => {
        Promise.all([
            api.get('/reports/sales').then(r => setSalesReport(r.data)).catch(()=>{}),
            api.get('/reports/inventory').then(r => setInvReport(r.data)).catch(()=>{}),
            api.get('/branches').then(r => {
                setBranches(r.data);
                if (r.data.length >= 2) {
                    setBranchA(r.data[0].id);
                    setBranchB(r.data[1].id);
                }
            }).catch(()=>{}),
            api.get('/products').then(r => {
                const prodList = r.data.data || r.data;
                setProducts(prodList);
                if (prodList.length >= 2) {
                    setProductA(prodList[0].id);
                    setProductB(prodList[1].id);
                }
            }).catch(()=>{}),
            api.get('/reports/products').then(r => setGlobalProdStats(r.data.products || [])).catch(()=>{}),
            api.get('/feedback').then(r => setAllFeedback(r.data.data || r.data)).catch(()=>{}),
        ]).finally(() => setLoading(false));
    }, []);

    // Load Branch A Comparison Data
    useEffect(() => {
        if (branchA) {
            api.get(`/reports/branch/${branchA}`)
                .then(r => setBranchDataA(r.data))
                .catch(console.error);
        }
    }, [branchA]);

    // Load Branch B Comparison Data
    useEffect(() => {
        if (branchB) {
            api.get(`/reports/branch/${branchB}`)
                .then(r => setBranchDataB(r.data))
                .catch(console.error);
        }
    }, [branchB]);

    // Load Product A Comparison Data
    useEffect(() => {
        if (productA) {
            api.get(`/products/${productA}`).then(r => setProdDataA(r.data)).catch(console.error);
            api.get(`/feedback?product_id=${productA}`).then(r => setProdReviewsA(r.data.data || r.data)).catch(console.error);
        }
    }, [productA]);

    // Load Product B Comparison Data
    useEffect(() => {
        if (productB) {
            api.get(`/products/${productB}`).then(r => setProdDataB(r.data)).catch(console.error);
            api.get(`/feedback?product_id=${productB}`).then(r => setProdReviewsB(r.data.data || r.data)).catch(console.error);
        }
    }, [productB]);

    if (loading) return <div className="p-8 text-center text-gray-400">Loading retail intelligence dashboard...</div>;

    // Helper: calculate average order ticket
    const getAvgOrder = (rev, ords) => ords > 0 ? `Rs. ${Math.round(rev / ords).toLocaleString()}` : 'Rs. 0';

    // Helper: calculate margins
    const getMargin = (price, cost) => {
        if (!price || !cost) return '—';
        const profit = price - cost;
        const pct = ((profit / price) * 100).toFixed(1);
        return `Rs. ${profit.toLocaleString()} (${pct}%)`;
    };

    // Helper: get global product sales volume
    const getUnitsSold = (sku) => {
        const match = globalProdStats.find(p => p.sku === sku);
        return match ? match.units_sold : 0;
    };

    // Helper: get average rating
    const getAvgRating = (reviews) => {
        if (!reviews || reviews.length === 0) return 'No reviews';
        const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
        return `⭐ ${(sum / reviews.length).toFixed(2)}`;
    };

    // Helper: get sentiments aggregates
    const getSentimentCount = (reviews, sentiment) => {
        if (!reviews) return 0;
        return reviews.filter(r => r.sentiments?.sentiment === sentiment).length;
    };

    // Prepare branch monthly sales comparison chart data
    const getBranchComparisonChartData = () => {
        const months = new Set([
            ...(branchDataA?.monthly_sales?.map(m => m.month) || []),
            ...(branchDataB?.monthly_sales?.map(m => m.month) || [])
        ]);
        const sortedMonths = Array.from(months).sort();

        const dataA = sortedMonths.map(m => {
            const match = branchDataA?.monthly_sales?.find(s => s.month === m);
            return match ? match.revenue : 0;
        });

        const dataB = sortedMonths.map(m => {
            const match = branchDataB?.monthly_sales?.find(s => s.month === m);
            return match ? match.revenue : 0;
        });

        return {
            labels: sortedMonths,
            datasets: [
                {
                    label: branchDataA?.branch?.name?.replace('ElectroStock - ', '') || 'Branch A',
                    data: dataA,
                    backgroundColor: 'rgba(59, 130, 246, 0.85)',
                    borderRadius: 6,
                },
                {
                    label: branchDataB?.branch?.name?.replace('ElectroStock - ', '') || 'Branch B',
                    data: dataB,
                    backgroundColor: 'rgba(168, 85, 247, 0.85)',
                    borderRadius: 6,
                }
            ]
        };
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 tracking-tight">📈 Retail Reports & Intelligence</h1>
                    <p className="text-gray-500 text-xs mt-1">Consolidated reports, side-by-side branch & product comparisons, and customer satisfaction aggregates</p>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex gap-2 bg-gray-100 p-1.5 rounded-xl self-start w-fit border border-gray-200">
                {['sales', 'inventory', 'comparison', 'reviews'].map(t => (
                    <button key={t} onClick={() => setTab(t)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${tab === t ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}>
                        {t === 'sales' ? '💰 Sales' : t === 'inventory' ? '📦 Inventory' : t === 'comparison' ? '🔄 Comparisons' : '⭐ NLP Reviews'}
                    </button>
                ))}
            </div>

            {/* ── Tab 1: Sales Report ── */}
            {tab === 'sales' && salesReport && (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                            <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider">Total Sales Revenue</p>
                            <p className="text-2xl font-extrabold text-green-600 mt-1">Rs. {Number(salesReport.total_revenue || 0).toLocaleString()}</p>
                        </div>
                        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                            <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider">Total Orders</p>
                            <p className="text-2xl font-extrabold text-gray-800 mt-1">{salesReport.total_orders || 0} completed</p>
                        </div>
                        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                            <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider">Average Ticket Size</p>
                            <p className="text-2xl font-extrabold text-blue-600 mt-1">{getAvgOrder(salesReport.total_revenue, salesReport.total_orders)}</p>
                        </div>
                    </div>
                    
                    <div className="bg-white rounded-2xl border border-gray-100 p-6">
                        <h3 className="font-bold text-gray-800 text-sm mb-4">🧾 Historical Orders Listing</h3>
                        <Table headers={['Receipt #', 'Branch', 'Staff', 'Grand Total', 'Payment', 'Status', 'Date']} emptyMsg="No sales records registered."
                            rows={(salesReport.sales || []).slice(0, 30).map(s => (
                                <tr key={s.id} className="border-t hover:bg-gray-50 transition-colors">
                                    <td className="px-4 py-3 font-mono text-xs font-bold">RCP-{String(s.id).padStart(6, '0')}</td>
                                    <td className="px-4 py-3 text-xs font-semibold">{s.branch?.name.replace('ElectroStock - ', '')}</td>
                                    <td className="px-4 py-3 text-gray-500">{s.user?.name}</td>
                                    <td className="px-4 py-3 font-extrabold text-green-600">Rs. {Number(s.total_amount).toLocaleString()}</td>
                                    <td className="px-4 py-3 capitalize">{s.payment_method?.replace('_', ' ')}</td>
                                    <td className="px-4 py-3"><Badge status={s.status} /></td>
                                    <td className="px-4 py-3 text-gray-400">{new Date(s.created_at).toLocaleDateString()}</td>
                                </tr>
                            ))}
                        />
                    </div>
                </div>
            )}

            {/* ── Tab 2: Inventory Report ── */}
            {tab === 'inventory' && invReport && (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                            <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider">Total Evaluated Stock Value</p>
                            <p className="text-2xl font-extrabold text-blue-600 mt-1">Rs. {Number(invReport.total_stock_value || 0).toLocaleString()}</p>
                        </div>
                        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                            <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider">Low Stock Warnings</p>
                            <p className="text-2xl font-extrabold text-red-600 mt-1">{invReport.low_stock_items?.length || 0} items</p>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-100 p-6">
                        <h3 className="font-bold text-gray-800 text-sm mb-4">📦 Live Stock Levels</h3>
                        <Table headers={['Product Name', 'Assigned Branch', 'Stock Level', 'Min Threshold', 'Max Threshold', 'Status Badge']} emptyMsg="No inventory records registered."
                            rows={(invReport.inventory || []).slice(0, 40).map((inv, i) => (
                                <tr key={i} className="border-t hover:bg-gray-50 transition-colors">
                                    <td className="px-4 py-3 font-semibold text-gray-700">{inv.product?.name}</td>
                                    <td className="px-4 py-3 text-gray-500 font-medium">{inv.branch?.name.replace('ElectroStock - ', '')}</td>
                                    <td className="px-4 py-3 font-bold text-base">{inv.current_stock} units</td>
                                    <td className="px-4 py-3 text-gray-400">{inv.min_stock}</td>
                                    <td className="px-4 py-3 text-gray-400">{inv.max_stock}</td>
                                    <td className="px-4 py-3">
                                        {inv.current_stock === 0 ? (
                                            <span className="px-2.5 py-1 rounded-full text-xxs font-bold bg-red-100 text-red-700 border border-red-200">Out of Stock</span>
                                        ) : inv.current_stock <= inv.min_stock ? (
                                            <span className="px-2.5 py-1 rounded-full text-xxs font-bold bg-orange-100 text-orange-700 border border-orange-200">Restock Soon</span>
                                        ) : (
                                            <span className="px-2.5 py-1 rounded-full text-xxs font-bold bg-green-100 text-green-700 border border-green-200">Secured</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        />
                    </div>
                </div>
            )}

            {/* ── Tab 3: Comparative Analysis Tab ── */}
            {tab === 'comparison' && (
                <div className="space-y-6">
                    {/* Comparative Subtabs */}
                    <div className="flex border-b border-gray-200">
                        <button onClick={() => setCompareType('branch')}
                            className={`pb-3 text-xs font-bold px-4 border-b-2 transition-all ${compareType === 'branch' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-400 hover:text-gray-700'}`}>
                            🏪 Branch Comparison
                        </button>
                        <button onClick={() => setCompareType('product')}
                            className={`pb-3 text-xs font-bold px-4 border-b-2 transition-all ${compareType === 'product' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-400 hover:text-gray-700'}`}>
                            🏷️ Product Comparison
                        </button>
                    </div>

                    {/* Branch Comparison Mode */}
                    {compareType === 'branch' && (
                        <div className="space-y-6">
                            {/* Branch Selectors */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-5 rounded-2xl border border-gray-200 shadow-xxs">
                                <div>
                                    <label className="block text-xxs font-bold text-gray-500 uppercase tracking-wider mb-1">Select Branch Store A:</label>
                                    <select value={branchA} onChange={e => setBranchA(e.target.value)}
                                        className="w-full bg-white border rounded-xl px-3 py-2 text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400">
                                        {branches.map(b => (
                                            <option key={b.id} value={b.id}>{b.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xxs font-bold text-gray-500 uppercase tracking-wider mb-1">Select Branch Store B:</label>
                                    <select value={branchB} onChange={e => setBranchB(e.target.value)}
                                        className="w-full bg-white border rounded-xl px-3 py-2 text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400">
                                        {branches.map(b => (
                                            <option key={b.id} value={b.id}>{b.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Side-by-Side Cards Comparison */}
                            {branchDataA && branchDataB && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Branch A Card */}
                                    <div className="bg-white rounded-2xl border border-gray-150 p-6 shadow-sm flex flex-col justify-between">
                                        <div className="border-b pb-4 mb-4">
                                            <span className="bg-blue-100 text-blue-700 font-bold text-xxs uppercase px-2.5 py-1 rounded-full">Store A</span>
                                            <h3 className="font-extrabold text-gray-800 text-lg mt-2">{branchDataA.branch?.name}</h3>
                                            <p className="text-gray-400 text-xxs mt-0.5">📍 {branchDataA.branch?.address}</p>
                                        </div>
                                        <div className="space-y-4">
                                            <div className="flex justify-between border-b pb-2"><span className="text-xs text-gray-500">Revenue (Total)</span><span className="text-sm font-bold text-green-600">Rs. {Number(branchDataA.total_revenue || 0).toLocaleString()}</span></div>
                                            <div className="flex justify-between border-b pb-2"><span className="text-xs text-gray-500">Orders Processed</span><span className="text-sm font-bold text-gray-700">{branchDataA.total_orders} Completed</span></div>
                                            <div className="flex justify-between border-b pb-2"><span className="text-xs text-gray-500">Average ticket size</span><span className="text-sm font-bold text-blue-600">{getAvgOrder(branchDataA.total_revenue, branchDataA.total_orders)}</span></div>
                                            <div className="flex justify-between"><span className="text-xs text-gray-500">Assigned products</span><span className="text-sm font-bold text-gray-800">{branchDataA.inventory?.length || 0} unique SKUs</span></div>
                                        </div>
                                    </div>

                                    {/* Branch B Card */}
                                    <div className="bg-white rounded-2xl border border-gray-150 p-6 shadow-sm flex flex-col justify-between">
                                        <div className="border-b pb-4 mb-4">
                                            <span className="bg-purple-100 text-purple-700 font-bold text-xxs uppercase px-2.5 py-1 rounded-full">Store B</span>
                                            <h3 className="font-extrabold text-gray-800 text-lg mt-2">{branchDataB.branch?.name}</h3>
                                            <p className="text-gray-400 text-xxs mt-0.5">📍 {branchDataB.branch?.address}</p>
                                        </div>
                                        <div className="space-y-4">
                                            <div className="flex justify-between border-b pb-2"><span className="text-xs text-gray-500">Revenue (Total)</span><span className="text-sm font-bold text-green-600">Rs. {Number(branchDataB.total_revenue || 0).toLocaleString()}</span></div>
                                            <div className="flex justify-between border-b pb-2"><span className="text-xs text-gray-500">Orders Processed</span><span className="text-sm font-bold text-gray-700">{branchDataB.total_orders} Completed</span></div>
                                            <div className="flex justify-between border-b pb-2"><span className="text-xs text-gray-500">Average ticket size</span><span className="text-sm font-bold text-blue-600">{getAvgOrder(branchDataB.total_revenue, branchDataB.total_orders)}</span></div>
                                            <div className="flex justify-between"><span className="text-xs text-gray-500">Assigned products</span><span className="text-sm font-bold text-gray-800">{branchDataB.inventory?.length || 0} unique SKUs</span></div>
                                        </div>
                                    </div>

                                    {/* Monthly Sales Comparison Graph */}
                                    <div className="bg-white rounded-2xl border border-gray-100 p-6 lg:col-span-2 shadow-sm">
                                        <h3 className="font-bold text-gray-800 text-sm mb-4">📅 Side-by-Side Monthly Sales Revenue Comparisons</h3>
                                        <div className="h-64 flex items-center justify-center">
                                            <ReportsBar data={getBranchComparisonChartData()} options={{
                                                responsive: true,
                                                maintainAspectRatio: false,
                                                scales: { y: { beginAtZero: true } }
                                            }} />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Product Comparison Mode */}
                    {compareType === 'product' && (
                        <div className="space-y-6">
                            {/* Product Selectors */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-5 rounded-2xl border border-gray-200 shadow-xxs">
                                <div>
                                    <label className="block text-xxs font-bold text-gray-500 uppercase tracking-wider mb-1">Select Product A:</label>
                                    <select value={productA} onChange={e => setProductA(e.target.value)}
                                        className="w-full bg-white border rounded-xl px-3 py-2 text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400">
                                        {products.map(p => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xxs font-bold text-gray-500 uppercase tracking-wider mb-1">Select Product B:</label>
                                    <select value={productB} onChange={e => setProductB(e.target.value)}
                                        className="w-full bg-white border rounded-xl px-3 py-2 text-xs font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400">
                                        {products.map(p => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Product Comparison Side-by-Side Table */}
                            {prodDataA && prodDataB && (
                                <div className="bg-white rounded-2xl border border-gray-150 p-6 shadow-sm space-y-6">
                                    <h3 className="font-bold text-gray-800 text-sm border-b pb-3">⚖️ Product Metrics Side-by-Side Comparison</h3>
                                    
                                    <div className="grid grid-cols-3 gap-4 text-xs">
                                        {/* Headers */}
                                        <div className="font-bold text-gray-400 uppercase tracking-wider pb-2 border-b">Feature comparison</div>
                                        <div className="font-extrabold text-blue-600 border-b pb-2">{prodDataA.name}</div>
                                        <div className="font-extrabold text-purple-600 border-b pb-2">{prodDataB.name}</div>

                                        {/* Brand */}
                                        <div className="font-semibold text-gray-500">Brand</div>
                                        <div className="font-bold text-gray-700">{prodDataA.brand || 'Generic'}</div>
                                        <div className="font-bold text-gray-700">{prodDataB.brand || 'Generic'}</div>

                                        {/* SKU */}
                                        <div className="font-semibold text-gray-500">SKU Code</div>
                                        <div className="font-mono text-gray-700">{prodDataA.sku}</div>
                                        <div className="font-mono text-gray-700">{prodDataB.sku}</div>

                                        {/* Prices */}
                                        <div className="font-semibold text-gray-500">Retail price</div>
                                        <div className="font-bold text-gray-800">Rs. {Number(prodDataA.price).toLocaleString()}</div>
                                        <div className="font-bold text-gray-800">Rs. {Number(prodDataB.price).toLocaleString()}</div>

                                        <div className="font-semibold text-gray-500">Wholesale cost</div>
                                        <div className="font-bold text-gray-500">Rs. {Number(prodDataA.cost_price || 0).toLocaleString()}</div>
                                        <div className="font-bold text-gray-500">Rs. {Number(prodDataB.cost_price || 0).toLocaleString()}</div>

                                        {/* Gross Profit Margin */}
                                        <div className="font-semibold text-gray-500">Gross profit margins</div>
                                        <div className="font-extrabold text-green-600">{getMargin(prodDataA.price, prodDataA.cost_price)}</div>
                                        <div className="font-extrabold text-green-600">{getMargin(prodDataB.price, prodDataB.cost_price)}</div>

                                        {/* Units Sold (Global) */}
                                        <div className="font-semibold text-gray-500">Sales volume sold</div>
                                        <div className="font-bold text-gray-800">{getUnitsSold(prodDataA.sku)} units</div>
                                        <div className="font-bold text-gray-800">{getUnitsSold(prodDataB.sku)} units</div>

                                        {/* Stock levels */}
                                        <div className="font-semibold text-gray-500">Current stock levels</div>
                                        <div className="space-y-1">
                                            {prodDataA.inventory?.map((inv, idx) => (
                                                <div key={idx} className="text-xxs">
                                                    <span className="font-bold text-gray-600">{inv.branch?.name.replace('ElectroStock - ', '')}:</span> {inv.current_stock}
                                                </div>
                                            ))}
                                        </div>
                                        <div className="space-y-1">
                                            {prodDataB.inventory?.map((inv, idx) => (
                                                <div key={idx} className="text-xxs">
                                                    <span className="font-bold text-gray-600">{inv.branch?.name.replace('ElectroStock - ', '')}:</span> {inv.current_stock}
                                                </div>
                                            ))}
                                        </div>

                                        {/* Reviews average rating */}
                                        <div className="font-semibold text-gray-500">Satisfaction ratings</div>
                                        <div className="font-extrabold text-gray-800">{getAvgRating(prodReviewsA)} ({prodReviewsA.length} reviews)</div>
                                        <div className="font-extrabold text-gray-800">{getAvgRating(prodReviewsB)} ({prodReviewsB.length} reviews)</div>

                                        {/* NLP sentiment analysis */}
                                        <div className="font-semibold text-gray-500">NLP sentiment breakdowns</div>
                                        <div className="space-y-1 text-xxs font-semibold">
                                            <span className="text-green-600">🟢 Positive: {getSentimentCount(prodReviewsA, 'positive')}</span> ·
                                            <span className="text-yellow-600"> 🟡 Neutral: {getSentimentCount(prodReviewsA, 'neutral')}</span> ·
                                            <span className="text-red-600"> 🔴 Negative: {getSentimentCount(prodReviewsA, 'negative')}</span>
                                        </div>
                                        <div className="space-y-1 text-xxs font-semibold">
                                            <span className="text-green-600">🟢 Positive: {getSentimentCount(prodReviewsB, 'positive')}</span> ·
                                            <span className="text-yellow-600"> 🟡 Neutral: {getSentimentCount(prodReviewsB, 'neutral')}</span> ·
                                            <span className="text-red-600"> 🔴 Negative: {getSentimentCount(prodReviewsB, 'negative')}</span>
                                        </div>
                                    </div>

                                    {/* Reviews Side-by-Side Comments */}
                                    <div className="border-t pt-4 grid grid-cols-2 gap-6 text-xxs">
                                        {/* Product A Comments */}
                                        <div>
                                            <h4 className="font-bold text-gray-600 mb-2 uppercase tracking-wider">Product A Feedback timeline</h4>
                                            <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                                                {prodReviewsA.length > 0 ? (
                                                    prodReviewsA.map((rev, idx) => (
                                                        <div key={idx} className="bg-gray-50 p-2.5 rounded-lg border leading-relaxed">
                                                            <div className="flex justify-between font-bold mb-1">
                                                                <span>{rev.customer?.name || 'Walk-in Customer'}</span>
                                                                <span className={rev.sentiments?.sentiment === 'positive' ? 'text-green-600' : rev.sentiments?.sentiment === 'negative' ? 'text-red-600' : 'text-yellow-600'}>
                                                                    {rev.sentiments?.sentiment?.toUpperCase()} ({rev.sentiments?.score > 0 ? '+' : ''}{rev.sentiments?.score?.toFixed(2)})
                                                                </span>
                                                            </div>
                                                            <p className="italic text-gray-500">"{rev.comments}"</p>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <p className="text-gray-400 font-medium py-4">No reviews logged for this product.</p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Product B Comments */}
                                        <div>
                                            <h4 className="font-bold text-gray-600 mb-2 uppercase tracking-wider">Product B Feedback timeline</h4>
                                            <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                                                {prodReviewsB.length > 0 ? (
                                                    prodReviewsB.map((rev, idx) => (
                                                        <div key={idx} className="bg-gray-50 p-2.5 rounded-lg border leading-relaxed">
                                                            <div className="flex justify-between font-bold mb-1">
                                                                <span>{rev.customer?.name || 'Walk-in Customer'}</span>
                                                                <span className={rev.sentiments?.sentiment === 'positive' ? 'text-green-600' : rev.sentiments?.sentiment === 'negative' ? 'text-red-600' : 'text-yellow-600'}>
                                                                    {rev.sentiments?.sentiment?.toUpperCase()} ({rev.sentiments?.score > 0 ? '+' : ''}{rev.sentiments?.score?.toFixed(2)})
                                                                </span>
                                                            </div>
                                                            <p className="italic text-gray-500">"{rev.comments}"</p>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <p className="text-gray-400 font-medium py-4">No reviews logged for this product.</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* ── Tab 4: Customer Reviews (NLP reviews breakdown) ── */}
            {tab === 'reviews' && (
                <div className="space-y-6">
                    {/* Reviews Summary Stats */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm text-center">
                            <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider">Average Rating</p>
                            <p className="text-3xl font-extrabold text-yellow-500 mt-1">⭐ {(allFeedback.reduce((acc, r) => acc + r.rating, 0) / Math.max(allFeedback.length, 1)).toFixed(2)}</p>
                            <p className="text-xxs text-gray-400 mt-1">Total {allFeedback.length} reviews</p>
                        </div>
                        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm text-center">
                            <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider text-green-600">Positive sentiments</p>
                            <p className="text-3xl font-extrabold text-green-600 mt-1">{allFeedback.filter(r => r.sentiments?.sentiment === 'positive').length}</p>
                            <p className="text-xxs text-gray-400 mt-1">High satisfaction remarks</p>
                        </div>
                        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm text-center">
                            <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider text-yellow-600">Neutral sentiments</p>
                            <p className="text-3xl font-extrabold text-yellow-500 mt-1">{allFeedback.filter(r => r.sentiments?.sentiment === 'neutral').length}</p>
                            <p className="text-xxs text-gray-400 mt-1">Balanced remarks</p>
                        </div>
                        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm text-center">
                            <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider text-red-600">Negative sentiments</p>
                            <p className="text-3xl font-extrabold text-red-600 mt-1">{allFeedback.filter(r => r.sentiments?.sentiment === 'negative').length}</p>
                            <p className="text-xxs text-gray-400 mt-1">Requiring immediate response</p>
                        </div>
                    </div>

                    {/* Detailed Review Listing */}
                    <div className="bg-white rounded-2xl border border-gray-100 p-6">
                        <h3 className="font-bold text-gray-800 text-sm mb-4">💬 Real-time Customer Reviews Registry</h3>
                        <Table headers={['Product Name', 'Customer Name', 'Rating Level', 'Comment Text', 'NLP Sentiment Classification', 'Date Logged']} emptyMsg="No product reviews found."
                            rows={allFeedback.map((fb, idx) => (
                                <tr key={idx} className="border-t hover:bg-gray-50 transition-colors text-xs">
                                    <td className="px-4 py-3 font-semibold text-gray-700">{fb.product?.name}</td>
                                    <td className="px-4 py-3 text-gray-500 font-medium">{fb.customer?.name || 'Walk-in'}</td>
                                    <td className="px-4 py-3 text-yellow-400 font-bold text-sm">{'★'.repeat(fb.rating)}{'☆'.repeat(5 - fb.rating)}</td>
                                    <td className="px-4 py-3 text-gray-500 italic">"{fb.comments}"</td>
                                    <td className="px-4 py-3 font-bold">
                                        <span className={`px-2.5 py-1 rounded-full text-xxs font-bold inline-flex items-center gap-1 ${fb.sentiments?.sentiment === 'positive' ? 'bg-green-50 text-green-700 border border-green-200' : fb.sentiments?.sentiment === 'negative' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-yellow-50 text-yellow-700 border border-yellow-200'}`}>
                                            {fb.sentiments?.sentiment?.toUpperCase()} ({fb.sentiments?.score > 0 ? '+' : ''}{fb.sentiments?.score?.toFixed(2) ?? '0.00'})
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-gray-400">{new Date(fb.created_at).toLocaleDateString()}</td>
                                </tr>
                            ))}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── USERS PAGE — FIX #5: DELETE + FIX #6: ERROR MESSAGES ────────────────────
export function UsersPage() {
    const { user: currentUser } = useAuthStore();
    const [users, setUsers]     = useState([]);
    const [branches, setBranches] = useState([]);
    const [modal, setModal]     = useState(false);
    const [form, setForm]       = useState({});
    const [errors, setErrors]   = useState({});
    const [apiError, setApiError] = useState('');
    const [saving, setSaving]   = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(null);

    useEffect(() => {
        load();
        api.get('/branches').then(r => setBranches(r.data));
    }, []);

    const load = () => api.get('/users').then(r => setUsers(r.data));

    const openModal = (user = {}) => { setForm(user.id ? { ...user, password: '' } : {}); setErrors({}); setApiError(''); setModal(true); };

    const handleSave = async () => {
        setErrors({}); setApiError(''); setSaving(true);
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        try {
            if (form.id) await api.put(`/users/${form.id}`, payload);
            else         await api.post('/users', payload);
            toast.success(form.id ? 'User updated!' : 'User created!');
            setModal(false); load();
        } catch (err) {
            const data = err.response?.data;
            if (data?.errors) setErrors(data.errors);
            else setApiError(data?.message || 'Failed to save user.');
        } finally { setSaving(false); }
    };

    // FIX #5: Delete/deactivate user
    const handleDelete = async (user) => {
        try {
            await api.delete(`/users/${user.id}`);
            toast.success(`"${user.name}" has been deactivated.`);
            setConfirmDelete(null);
            load();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to deactivate user.');
            setConfirmDelete(null);
        }
    };

    const roleColors = { owner:'bg-purple-100 text-purple-700', branch_manager:'bg-blue-100 text-blue-700', sales_staff:'bg-gray-100 text-gray-700' };

    return (
        <div className="p-6">
            <PageHeader title="👥 User Management"
                action={
                    <button onClick={() => openModal()}
                        className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm hover:bg-blue-700 font-medium shadow">
                        + Add User
                    </button>
                }
            />

            <Table
                headers={['Name','Email','Role','Branch','Status','Actions']}
                emptyMsg="No users found."
                rows={users.map(u => (
                    <tr key={u.id} className="border-t hover:bg-gray-50">
                        <td className="px-4 py-3">
                            <p className="font-medium">{u.name}</p>
                            {u.id === currentUser?.id && <p className="text-xs text-blue-500 font-medium">← You</p>}
                        </td>
                        <td className="px-4 py-3 text-gray-500 text-sm">{u.email}</td>
                        <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${roleColors[u.role]||'bg-gray-100 text-gray-700'}`}>
                                {u.role?.replace('_', ' ')}
                            </span>
                        </td>
                        <td className="px-4 py-3 text-gray-500 text-sm">{u.branch?.name || <span className="italic text-gray-300">All Branches</span>}</td>
                        <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                {u.is_active ? '● Active' : '● Inactive'}
                            </span>
                        </td>
                        <td className="px-4 py-3">
                            <div className="flex gap-2">
                                <button onClick={() => openModal(u)} className="bg-blue-500 text-white px-3 py-1 rounded-lg text-xs hover:bg-blue-600">✏️ Edit</button>
                                {/* FIX #5: Delete button — disabled for self */}
                                {u.id !== currentUser?.id && u.is_active && (
                                    <button onClick={() => setConfirmDelete(u)} className="bg-red-500 text-white px-3 py-1 rounded-lg text-xs hover:bg-red-600">
                                        🗑️ Deactivate
                                    </button>
                                )}
                            </div>
                        </td>
                    </tr>
                ))}
            />

            {/* Confirm Delete Modal */}
            {confirmDelete && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
                        <div className="text-center mb-4">
                            <div className="text-5xl mb-3">⚠️</div>
                            <h3 className="text-lg font-bold text-gray-800">Deactivate User?</h3>
                            <p className="text-gray-500 text-sm mt-2">
                                Are you sure you want to deactivate <strong>"{confirmDelete.name}"</strong>?
                                They will no longer be able to log in. This action can be reversed by editing the user.
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <button onClick={() => setConfirmDelete(null)} className="flex-1 border px-4 py-2 rounded-xl text-sm hover:bg-gray-50">
                                Cancel
                            </button>
                            <button onClick={() => handleDelete(confirmDelete)} className="flex-1 bg-red-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-red-700">
                                Yes, Deactivate
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add/Edit User Modal */}
            {modal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-auto">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl my-4">
                        <div className="flex justify-between items-center mb-5">
                            <h2 className="text-lg font-bold">{form.id ? '✏️ Edit User' : '➕ Add New User'}</h2>
                            <button onClick={() => setModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
                        </div>

                        <ApiError message={apiError} onClose={() => setApiError('')} />

                        <div className="space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Full Name <span className="text-red-500">*</span></label>
                                <input value={form.name||''} onChange={e => { setForm({...form,name:e.target.value}); setErrors({...errors,name:''}); }}
                                    placeholder="Muhammad Umair Naseer" className={inputCls(errors.name)} />
                                <FieldError error={errors.name} />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Email Address <span className="text-red-500">*</span></label>
                                <input type="email" value={form.email||''} onChange={e => { setForm({...form,email:e.target.value}); setErrors({...errors,email:''}); }}
                                    placeholder="user@gmail.com" className={inputCls(errors.email)} />
                                <FieldError error={errors.email} />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">
                                    {form.id ? 'New Password (leave blank to keep current)' : 'Password'} {!form.id && <span className="text-red-500">*</span>}
                                </label>
                                <input type="password" value={form.password||''} onChange={e => { setForm({...form,password:e.target.value}); setErrors({...errors,password:''}); }}
                                    placeholder={form.id ? '••••••••' : 'Min. 8 characters'} className={inputCls(errors.password)} />
                                <FieldError error={errors.password} />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Role <span className="text-red-500">*</span></label>
                                <select value={form.role||''} onChange={e => { setForm({...form,role:e.target.value}); setErrors({...errors,role:''}); }}
                                    className={inputCls(errors.role)}>
                                    <option value="">-- Select Role --</option>
                                    <option value="owner">Owner (Full Access)</option>
                                    <option value="branch_manager">Branch Manager</option>
                                    <option value="sales_staff">Sales Staff</option>
                                </select>
                                <FieldError error={errors.role} />
                            </div>

                            {form.role !== 'owner' && (
                                <div>
                                    <label className="block text-xs font-medium text-gray-600 mb-1">
                                        Assign Branch <span className="text-gray-400 font-normal">(required for non-owners)</span>
                                    </label>
                                    <select value={form.branch_id||''} onChange={e => { setForm({...form,branch_id:e.target.value}); setErrors({...errors,branch_id:''}); }}
                                        className={inputCls(errors.branch_id)}>
                                        <option value="">-- Select Branch --</option>
                                        {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                                    </select>
                                    <FieldError error={errors.branch_id} />
                                </div>
                            )}

                            {form.id && (
                                <div className="flex items-center gap-2 bg-gray-50 rounded-xl p-3">
                                    <input type="checkbox" id="is_active" checked={!!form.is_active} onChange={e => setForm({...form,is_active:e.target.checked})} className="rounded" />
                                    <label htmlFor="is_active" className="text-sm text-gray-700 cursor-pointer">Account is Active</label>
                                </div>
                            )}
                        </div>

                        <div className="flex gap-3 mt-5 justify-end">
                            <button onClick={() => setModal(false)} className="border px-4 py-2 rounded-xl text-sm hover:bg-gray-50">Cancel</button>
                            <button onClick={handleSave} disabled={saving}
                                className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-medium disabled:opacity-50 hover:bg-blue-700 flex items-center gap-2">
                                {saving
                                    ? <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>Saving...</>
                                    : (form.id ? '💾 Update User' : '✅ Create User')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

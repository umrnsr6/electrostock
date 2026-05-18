import React, { useState, useEffect, useRef } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useAuthStore } from '../hooks/useAuthStore';

// ── Receipt Modal ─────────────────────────────────────────────────────────────
function ReceiptModal({ sale, onClose }) {
    const printRef = useRef();
    const [selectedProduct, setSelectedProduct] = useState(sale?.items?.[0]?.product_id || '');
    const [rating, setRating] = useState(5);
    const [comments, setComments] = useState('');
    const [loading, setLoading] = useState(false);
    const [feedbackResult, setFeedbackResult] = useState(null);
    const [error, setError] = useState('');

    const handlePrint = () => {
        const content = printRef.current.innerHTML;
        const win = window.open('', '_blank');
        win.document.write(`
            <html><head><title>Receipt</title>
            <style>
                body { font-family: 'Courier New', monospace; font-size: 12px; width: 300px; margin: 0 auto; padding: 10px; }
                h2 { text-align: center; font-size: 16px; margin: 0; }
                .center { text-align: center; }
                .line { border-top: 1px dashed #000; margin: 8px 0; }
                table { width: 100%; }
                td { padding: 2px 0; }
                .right { text-align: right; }
                .bold { font-weight: bold; }
                @media print { button { display: none; } }
            </style>
            </head><body>${content}</body></html>
        `);
        win.document.close();
        win.print();
    };

    const handleFeedbackSubmit = async () => {
        if (!selectedProduct) { setError('Please select a product first.'); return; }
        setLoading(true);
        setError('');
        try {
            const { data } = await api.post('/feedback', {
                product_id: selectedProduct,
                customer_id: sale.customer_id,
                rating: rating,
                comments: comments,
            });
            setFeedbackResult(data.feedback);
            toast.success('Feedback recorded & analyzed by AI!');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to submit feedback.');
        } finally {
            setLoading(false);
        }
    };

    if (!sale) return null;

    const items = sale.items || [];
    const subtotal = items.reduce((s, i) => s + (i.unit_price * i.quantity), 0);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-65 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col md:flex-row overflow-hidden border border-gray-100 animate-in fade-in zoom-in-95 duration-200">
                
                {/* ── LEFT: Receipt Body ── */}
                <div className="w-full md:w-1/2 flex flex-col border-b md:border-b-0 md:border-r">
                    {/* Toolbar */}
                    <div className="flex items-center justify-between p-4 border-b bg-gray-50">
                        <h3 className="font-bold text-gray-800 text-sm flex items-center gap-1.5">🧾 Customer Receipt</h3>
                        <button onClick={handlePrint}
                            className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-blue-700 flex items-center gap-1 font-semibold">
                            🖨️ Print Receipt
                        </button>
                    </div>

                    <div ref={printRef} className="p-6 font-mono text-xs overflow-y-auto max-h-[60vh] bg-white">
                        <h2 className="text-center text-base font-bold mb-0">⚡ ElectroStock</h2>
                        <p className="text-center text-gray-500 mb-1">{sale.branch?.name}</p>
                        <p className="text-center text-gray-400 text-xxs">{sale.branch?.address}</p>
                        <div className="border-t border-dashed my-2" />

                        <div className="flex justify-between mb-1">
                            <span className="text-gray-500">Receipt:</span>
                            <span className="font-bold">RCP-{String(sale.id).padStart(6,'0')}</span>
                        </div>
                        <div className="flex justify-between mb-1">
                            <span className="text-gray-500">Date:</span>
                            <span>{new Date(sale.created_at).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between mb-1">
                            <span className="text-gray-500">Cashier:</span>
                            <span>{sale.user?.name}</span>
                        </div>
                        {sale.customer && (
                            <div className="flex justify-between mb-1">
                                <span className="text-gray-500">Customer:</span>
                                <span>{sale.customer.name}</span>
                            </div>
                        )}
                        <div className="border-t border-dashed my-2" />

                        {/* Items */}
                        <table className="w-full text-xs mb-2">
                            <thead>
                                <tr className="border-b border-dashed">
                                    <th className="text-left pb-1">Item</th>
                                    <th className="text-right pb-1">Qty</th>
                                    <th className="text-right pb-1">Price</th>
                                    <th className="text-right pb-1">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item, i) => (
                                    <tr key={i} className="border-b border-dotted">
                                        <td className="py-1 pr-1 leading-tight">{item.product?.name}</td>
                                        <td className="text-right py-1">{item.quantity}</td>
                                        <td className="text-right py-1">{Number(item.unit_price).toLocaleString()}</td>
                                        <td className="text-right py-1">{(item.unit_price * item.quantity).toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div className="border-t border-dashed my-2" />
                        <div className="flex justify-between"><span>Subtotal</span><span>Rs. {subtotal.toLocaleString()}</span></div>
                        {sale.discount > 0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>- Rs. {Number(sale.discount).toLocaleString()}</span></div>}
                        <div className="flex justify-between font-bold text-sm mt-1 pt-1 border-t border-dashed">
                            <span>TOTAL</span>
                            <span>Rs. {Number(sale.total_amount).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-gray-500 mt-1">
                            <span>Payment</span>
                            <span>{sale.payment_method?.replace('_',' ').toUpperCase()}</span>
                        </div>
                        <div className="border-t border-dashed my-3" />
                        <p className="text-center text-gray-500">Thank you for your purchase!</p>
                        <p className="text-center text-gray-400 text-xxs mt-1">ElectroStock — Islamabad & Rawalpindi</p>
                    </div>
                </div>

                {/* ── RIGHT: Customer Feedback Capture & Real Sentiment analysis ── */}
                <div className="w-full md:w-1/2 flex flex-col bg-gray-50 p-6">
                    <div className="flex justify-between items-center mb-4 pb-2 border-b">
                        <h3 className="font-bold text-gray-800 text-sm flex items-center gap-1.5">📝 Capture Customer Review</h3>
                        <button onClick={onClose}
                            className="text-gray-400 hover:text-gray-600 text-lg font-bold leading-none">
                            ✕
                        </button>
                    </div>

                    {!feedbackResult ? (
                        <div className="flex-1 flex flex-col justify-between space-y-4">
                            <div className="space-y-3">
                                <p className="text-xs text-gray-500 leading-normal">
                                    Ask the customer about their experience with any of the purchased items to compute a live AI sentiment classification score.
                                </p>

                                {error && (
                                    <div className="bg-red-50 text-red-600 border border-red-200 text-xs p-2.5 rounded-lg font-medium">
                                        ⚠️ {error}
                                    </div>
                                )}

                                {/* Product select dropdown */}
                                <div>
                                    <label className="block text-xxs font-bold text-gray-500 uppercase tracking-wider mb-1">Select Purchased Product:</label>
                                    <select value={selectedProduct} onChange={e => setSelectedProduct(e.target.value)}
                                        className="w-full border rounded-xl px-3 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 font-medium">
                                        <option value="">-- Select Product --</option>
                                        {items.map(item => (
                                            <option key={item.product_id} value={item.product_id}>{item.product?.name}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* Rating selection */}
                                <div>
                                    <label className="block text-xxs font-bold text-gray-500 uppercase tracking-wider mb-1">Overall Satisfaction Rating:</label>
                                    <div className="flex gap-2">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <button key={star} onClick={() => setRating(star)}
                                                className={`text-xl transition-transform active:scale-95 ${star <= rating ? 'text-yellow-400' : 'text-gray-300'}`}>
                                                ★
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Comments Text Area */}
                                <div>
                                    <label className="block text-xxs font-bold text-gray-500 uppercase tracking-wider mb-1">Customer Comments / Review Text:</label>
                                    <textarea value={comments} onChange={e => setComments(e.target.value)}
                                        placeholder="Type actual feedback e.g., 'Incredible screen quality, very happy!' or 'Terrible wire, it snapped instantly'"
                                        rows={4}
                                        className="w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white font-medium placeholder-gray-400 resize-none"
                                    />
                                </div>
                            </div>

                            <button onClick={handleFeedbackSubmit} disabled={loading || !comments.trim()}
                                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded-xl text-xs disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5">
                                {loading ? (
                                    <>
                                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
                                        Running AI Sentiment Analysis...
                                    </>
                                ) : '🧠 Submit & Analyze Sentiment Score'}
                            </button>
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col justify-between">
                            <div className="space-y-4 text-center py-6 bg-white p-5 rounded-2xl border border-gray-200">
                                <div className="text-4xl">
                                    {feedbackResult.sentiments?.sentiment === 'positive' ? '🟢' : feedbackResult.sentiments?.sentiment === 'negative' ? '🔴' : '🟡'}
                                </div>
                                
                                <div>
                                    <p className="text-xxs uppercase tracking-wider font-bold text-gray-400">NLP Sentiment Classification</p>
                                    <h4 className="text-lg font-extrabold capitalize text-gray-800 mt-1">
                                        {feedbackResult.sentiments?.sentiment} Sentiment
                                    </h4>
                                </div>

                                <div className="bg-gray-50 rounded-xl p-3 inline-block border border-gray-100">
                                    <p className="text-xxs font-bold text-gray-400 uppercase tracking-wider">VADER polarity score</p>
                                    <p className={`text-2xl font-black mt-1 ${feedbackResult.sentiments?.score > 0 ? 'text-green-600' : feedbackResult.sentiments?.score < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                                        {feedbackResult.sentiments?.score > 0 ? '+' : ''}{feedbackResult.sentiments?.score?.toFixed(3) ?? '0.000'}
                                    </p>
                                </div>

                                <div className="text-left border-t pt-3 space-y-1.5 text-xxs font-medium text-gray-500">
                                    <p><span className="font-bold text-gray-700">Product:</span> {items.find(i=>i.product_id == feedbackResult.product_id)?.product?.name}</p>
                                    <p><span className="font-bold text-gray-700">Rating:</span> {'⭐'.repeat(feedbackResult.rating)} ({feedbackResult.rating}/5)</p>
                                    <p className="italic leading-normal"><span className="font-bold text-gray-700 not-italic">Comments:</span> "{feedbackResult.comments}"</p>
                                    <p className="text-gray-400 mt-1"><span className="font-bold">Model Method:</span> {feedbackResult.sentiments?.method?.replace('_',' ') || 'vader_engine'}</p>
                                </div>
                            </div>

                            <div className="flex gap-2 mt-4">
                                <button onClick={handleReset}
                                    className="flex-1 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-bold py-2 rounded-xl text-xs transition-colors">
                                    🔄 Another Review
                                </button>
                                <button onClick={onClose}
                                    className="flex-1 bg-gray-800 hover:bg-gray-900 text-white font-bold py-2 rounded-xl text-xs transition-colors">
                                    ✕ Close Modal
                                </button>
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}

// ── Error Alert ───────────────────────────────────────────────────────────────
function ErrorAlert({ message, onClose }) {
    if (!message) return null;
    return (
        <div className="bg-red-50 border border-red-300 rounded-xl px-4 py-3 mb-3 flex items-start gap-2">
            <span className="text-red-500 text-lg mt-0.5">⚠️</span>
            <div className="flex-1">
                <p className="text-red-700 text-sm font-medium">{message}</p>
            </div>
            <button onClick={onClose} className="text-red-400 hover:text-red-600 text-lg leading-none">×</button>
        </div>
    );
}

// ── New Customer Modal ──
function NewCustomerModal({ onSave, onClose }) {
    const [form, setForm]     = useState({ name: '', phone: '', email: '', address: '' });
    const [saving, setSaving] = useState(false);
    const [error, setError]   = useState('');

    const handleSave = async () => {
        if (!form.name.trim()) { setError('Customer name is required.'); return; }
        setSaving(true);
        try {
            const { data } = await api.post('/customers', form);
            toast.success('Customer added successfully!');
            onSave(data.customer || data);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to add customer.');
        } finally { setSaving(false); }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
                <div className="flex items-center justify-between p-4 border-b">
                    <h3 className="font-bold text-gray-800">➕ Add New Customer</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
                </div>
                <div className="p-5 space-y-3">
                    {error && <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-red-700 text-xs">{error}</div>}
                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Full Name <span className="text-red-500">*</span></label>
                        <input value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                            placeholder="e.g. Ahmed Khan" autoFocus
                            className="w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Phone Number</label>
                        <input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}
                            placeholder="e.g. 0300-1234567" type="tel"
                            className="w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Email (optional)</label>
                        <input value={form.email} onChange={e => setForm({...form, email: e.target.value})}
                            placeholder="customer@email.com" type="email"
                            className="w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Address (optional)</label>
                        <input value={form.address} onChange={e => setForm({...form, address: e.target.value})}
                            placeholder="e.g. House 5, Sector F-8, Islamabad"
                            className="w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                    </div>
                </div>
                <div className="flex gap-3 p-4 pt-0">
                    <button onClick={onClose} className="flex-1 border px-4 py-2 rounded-xl text-sm hover:bg-gray-50">Cancel</button>
                    <button onClick={handleSave} disabled={saving}
                        className="flex-1 bg-blue-600 text-slate-900 px-4 py-2 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                        {saving ? 'Saving...' : '✅ Add Customer'}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── Main POS Page ─────────────────────────────────────────────────────────────
export default function POSPage() {
    const { user }  = useAuthStore();
    const [products, setProducts]         = useState([]);
    const [branches, setBranches]         = useState([]);
    const [customers, setCustomers]       = useState([]);
    const [cart, setCart]                 = useState([]);
    const [search, setSearch]             = useState('');
    const [selectedBranch, setSelectedBranch] = useState(user?.branch_id?.toString() || '');
    const [selectedCustomer, setSelectedCustomer] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [discount, setDiscount]         = useState(0);
    const [loading, setLoading]           = useState(false);
    const [receipt, setReceipt]           = useState(null);   // FIX #3
    const [error, setError]               = useState('');
    const [newCustModal, setNewCustModal] = useState(false);

    useEffect(() => {
        api.get('/branches').then(r => setBranches(r.data));
        api.get('/customers').then(r => setCustomers(r.data.data || r.data));
    }, []);

    useEffect(() => {
        const t = setTimeout(() => loadProducts(), 300);
        return () => clearTimeout(t);
    }, [search, selectedBranch]);

    const loadProducts = () => {
        if (!selectedBranch) return;
        api.get('/products', { params: { search, per_page: 60 } })
            .then(r => setProducts(r.data.data || r.data));
    };

    const getStock = (product) => {
        const inv = product.inventory?.find(i => i.branch_id == selectedBranch);
        return inv?.current_stock ?? 0;
    };

    const addToCart = (product) => {
        if (!selectedBranch) { toast.error('Please select a branch first.'); return; }
        const stock = getStock(product);
        const inCart = cart.find(i => i.product_id === product.id)?.quantity ?? 0;
        if (inCart >= stock) {
            toast.error(`Only ${stock} units available for "${product.name}"`);
            return;
        }
        setCart(prev => {
            const existing = prev.find(i => i.product_id === product.id);
            if (existing) return prev.map(i => i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
            return [...prev, { product_id: product.id, name: product.name, sku: product.sku, unit_price: product.price, quantity: 1, discount: 0 }];
        });
        setError('');
    };

    const updateQty = (productId, qty) => {
        if (qty < 1) { removeFromCart(productId); return; }
        setCart(prev => prev.map(i => i.product_id === productId ? { ...i, quantity: qty } : i));
    };

    const removeFromCart = (productId) => setCart(prev => prev.filter(i => i.product_id !== productId));

    const handleNewCustomer = (newCustomer) => {
        setCustomers(prev => [newCustomer, ...prev]);
        setSelectedCustomer(String(newCustomer.id));
        setNewCustModal(false);
    };

    const subtotal = cart.reduce((s, i) => s + (i.unit_price * i.quantity - (i.discount || 0)), 0);
    const total    = Math.max(0, subtotal - Number(discount || 0));

    const handleSale = async () => {
        setError('');
        if (!selectedBranch) { setError('Please select a branch to continue.'); return; }
        if (cart.length === 0) { setError('Your cart is empty. Add products before processing a sale.'); return; }

        setLoading(true);
        try {
            const { data } = await api.post('/sales', {
                branch_id: selectedBranch,
                customer_id: selectedCustomer || null,
                payment_method: paymentMethod,
                discount: Number(discount || 0),
                items: cart,
            });

            // FIX #3: Show receipt immediately
            setReceipt(data.sale);
            setCart([]);
            setDiscount(0);
            setSelectedCustomer('');
            toast.success(`Sale completed! Rs. ${Number(data.sale.total_amount).toLocaleString()}`);
        } catch (err) {
            const msg = err.response?.data?.message || 'Sale failed. Please try again.';
            setError(msg);
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex h-full bg-gray-50">
            {/* Receipt Modal - FIX #3 */}
            {receipt && <ReceiptModal sale={receipt} onClose={() => setReceipt(null)} />}
            {newCustModal && <NewCustomerModal onSave={handleNewCustomer} onClose={() => setNewCustModal(false)} />}

            {/* ── Products Panel ── */}
            <div className="flex-1 p-4 overflow-auto">
                <div className="flex gap-3 mb-4 flex-wrap">
                    {/* Branch selector — locked for non-owner */}
                    {user?.role === 'owner' ? (
                        <select value={selectedBranch} onChange={e => setSelectedBranch(e.target.value)}
                            className="border rounded-xl px-3 py-2 text-sm bg-white shadow-sm focus:ring-2 focus:ring-blue-400 focus:outline-none">
                            <option value="">Select Branch</option>
                            {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </select>
                    ) : (
                        <div className="border rounded-xl px-3 py-2 text-sm bg-gray-100 text-gray-600">
                            📍 {branches.find(b => b.id == selectedBranch)?.name || 'Your Branch'}
                        </div>
                    )}

                    <input value={search} onChange={e => setSearch(e.target.value)}
                        placeholder="🔍 Search products or scan barcode..."
                        className="flex-1 border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-blue-400 focus:outline-none bg-white shadow-sm" />
                </div>

                {!selectedBranch && (
                    <div className="text-center py-16 text-gray-400">
                        <div className="text-5xl mb-3">🏪</div>
                        <p className="text-lg">Select a branch to view products</p>
                    </div>
                )}

                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                    {products.map(product => {
                        const stock = getStock(product);
                        const outOfStock = stock === 0;
                        return (
                            <button key={product.id} onClick={() => addToCart(product)} disabled={outOfStock}
                                className={`bg-white border rounded-xl p-3 text-left transition-all ${
                                    outOfStock ? 'opacity-50 cursor-not-allowed border-gray-200' : 'hover:border-blue-500 hover:shadow-md cursor-pointer'
                                }`}>
                                <p className="font-semibold text-sm text-gray-800 truncate">{product.name}</p>
                                <p className="text-xs text-gray-400 mt-0.5">{product.brand} · {product.sku}</p>
                                <p className="text-blue-600 font-bold mt-2">Rs. {Number(product.price).toLocaleString()}</p>
                                <p className={`text-xs mt-1 ${outOfStock ? 'text-red-500 font-medium' : stock <= 5 ? 'text-orange-500' : 'text-gray-400'}`}>
                                    {outOfStock ? '❌ Out of stock' : stock <= 5 ? `⚠️ Only ${stock} left` : `✅ ${stock} in stock`}
                                </p>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ── Cart Panel ── */}
            <div className="w-80 bg-white flex flex-col shadow-lg border-l">
                <div className="p-4 bg-blue-900 text-white">
                    <h2 className="font-bold text-lg">🛒 Cart</h2>
                    <p className="text-blue-200 text-xs">{cart.length} item{cart.length !== 1 ? 's' : ''}</p>
                </div>

                <div className="flex-1 overflow-auto p-3 space-y-2">
                    {cart.length === 0
                        ? <div className="text-center py-10 text-gray-400"><div className="text-4xl mb-2">🛒</div><p className="text-sm">Cart is empty</p></div>
                        : cart.map(item => (
                            <div key={item.product_id} className="bg-gray-50 rounded-xl p-3 border">
                                <div className="flex justify-between items-start gap-2">
                                    <p className="text-sm font-medium text-gray-800 leading-tight">{item.name}</p>
                                    <button onClick={() => removeFromCart(item.product_id)} className="text-red-400 hover:text-red-600 shrink-0 text-lg leading-none">×</button>
                                </div>
                                <p className="text-xs text-gray-400 mt-0.5">{item.sku}</p>
                                <div className="flex items-center justify-between mt-2">
                                    <div className="flex items-center gap-1">
                                        <button onClick={() => updateQty(item.product_id, item.quantity - 1)} className="w-7 h-7 bg-white border rounded-lg text-sm font-bold hover:bg-gray-100">−</button>
                                        <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                                        <button onClick={() => updateQty(item.product_id, item.quantity + 1)} className="w-7 h-7 bg-white border rounded-lg text-sm font-bold hover:bg-gray-100">+</button>
                                    </div>
                                    <p className="text-blue-600 font-bold text-sm">Rs. {(item.unit_price * item.quantity).toLocaleString()}</p>
                                </div>
                            </div>
                        ))
                    }
                </div>

                {/* Totals & Checkout */}
                <div className="p-4 border-t space-y-3">
                    <ErrorAlert message={error} onClose={() => setError('')} />

                    {/* Customer */}
                    <div>
                        <div className="flex items-center justify-between mb-1">
                            <label className="text-xs text-gray-500">Customer (optional)</label>
                            <button onClick={() => setNewCustModal(true)}
                                className="text-xs text-blue-600 hover:underline font-medium">
                                + New Customer
                            </button>
                        </div>
                        <select value={selectedCustomer} onChange={e => setSelectedCustomer(e.target.value)}
                            className="w-full border rounded-xl px-3 py-1.5 text-sm bg-white focus:ring-2 focus:ring-blue-400 focus:outline-none">
                            <option value="">Walk-in Customer</option>
                            {customers.map(c => <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ''}</option>)}
                        </select>
                    </div>

                    {/* Summary */}
                    <div className="space-y-1 text-sm">
                        <div className="flex justify-between text-gray-600">
                            <span>Subtotal</span>
                            <span>Rs. {subtotal.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between text-gray-600">
                            <span>Discount (Rs.)</span>
                            <input type="number" value={discount} onChange={e => setDiscount(e.target.value)} min="0"
                                className="w-24 border rounded-lg px-2 py-1 text-right text-sm focus:ring-2 focus:ring-blue-400 focus:outline-none" />
                        </div>
                        <div className="flex justify-between font-bold text-base pt-2 border-t">
                            <span>TOTAL</span>
                            <span className="text-green-600">Rs. {total.toLocaleString()}</span>
                        </div>
                    </div>

                    {/* Payment */}
                    <div>
                        <label className="text-xs text-gray-500 mb-1 block">Payment Method</label>
                        <div className="grid grid-cols-3 gap-1">
                            {[['cash','💵 Cash'],['card','💳 Card'],['bank_transfer','🏦 Bank']].map(([val, label]) => (
                                <button key={val} onClick={() => setPaymentMethod(val)}
                                    className={`py-1.5 rounded-lg text-xs font-medium border transition-colors ${paymentMethod === val ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}>
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button onClick={handleSale} disabled={loading || cart.length === 0}
                        className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl disabled:opacity-50 transition-colors flex items-center justify-center gap-2">
                        {loading
                            ? <><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>Processing...</>
                            : '✅ Complete Sale & Print Receipt'}
                    </button>
                </div>
            </div>
        </div>
    );
}

import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { MdAdd, MdShoppingCart, MdTableBar, MdRestaurantMenu, MdPerson } from 'react-icons/md';

const API = import.meta.env.VITE_API_URL || '/api';

const statusColors = {
  Pending: 'bg-yellow-500/20 text-yellow-400',
  Processing: 'bg-blue-500/20 text-blue-400',
  Pay: 'bg-green-500/20 text-green-400',
};

const statusOptions = ['Pending', 'Processing', 'Pay'];

const OrderManagement = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [tables, setTables] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTable, setSelectedTable] = useState('');
  const [cart, setCart] = useState([]);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [tablesRes, menuRes, ordersRes] = await Promise.all([
        axios.get(`${API}/tables`),
        axios.get(`${API}/menu`),
        axios.get(`${API}/orders${filterStatus ? `?status=${filterStatus}` : ''}`),
      ]);
      setTables(tablesRes.data);
      setMenuItems(menuRes.data);
      setOrders(ordersRes.data);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (showOrderForm) return;
    const fetchOrders = async () => {
      try {
        const res = await axios.get(`${API}/orders${filterStatus ? `?status=${filterStatus}` : ''}`);
        setOrders(res.data);
      } catch (err) {
        toast.error('Failed to load orders');
      }
    };
    fetchOrders();
  }, [filterStatus, showOrderForm]);

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItem === item._id);
      if (existing) {
        return prev.map((c) =>
          c.menuItem === item._id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [
        ...prev,
        {
          menuItem: item._id,
          name: item.name,
          price: item.price,
          quantity: 1,
        },
      ];
    });
  };

  const removeFromCart = (itemId) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItem === itemId);
      if (existing && existing.quantity > 1) {
        return prev.map((c) =>
          c.menuItem === itemId ? { ...c, quantity: c.quantity - 1 } : c
        );
      }
      return prev.filter((c) => c.menuItem !== itemId);
    });
  };

  const placeOrder = async () => {
    if (!selectedTable) {
      toast.error('Please select a table');
      return;
    }
    if (cart.length === 0) {
      toast.error('Please add items to the order');
      return;
    }
    try {
      await axios.post(`${API}/orders`, {
        table: selectedTable,
        items: cart,
      });
      toast.success('Order placed!');
      setCart([]);
      setSelectedTable('');
      setShowOrderForm(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    }
  };

  const updateStatus = async (orderId, newStatus) => {
    try {
      await axios.put(`${API}/orders/${orderId}/status`, { status: newStatus });
      toast.success(`Order ${newStatus}`);
      fetchData();
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const getCartTotal = () => cart.reduce((sum, c) => sum + c.price * c.quantity, 0);

  const groupedItems = menuItems.reduce((groups, item) => {
    if (!groups[item.category]) groups[item.category] = [];
    groups[item.category].push(item);
    return groups;
  }, {});

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Order Management</h1>
          <p className="text-slate-400">{orders.length} total orders</p>
        </div>
        <button
          onClick={() => setShowOrderForm(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-primary-500/20"
        >
          <MdAdd className="text-xl" />
          New Order
        </button>
      </div>

      {/* Status Filter */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setFilterStatus('')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
            !filterStatus
              ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30'
              : 'bg-slate-800/50 text-slate-400 hover:bg-slate-700/50 border border-transparent'
          }`}
        >
          All
        </button>
        {statusOptions.map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              filterStatus === s
                ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30'
                : 'bg-slate-800/50 text-slate-400 hover:bg-slate-700/50 border border-transparent'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* New Order Modal */}
      {showOrderForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">New Order</h2>
              <button
                onClick={() => { setShowOrderForm(false); setCart([]); setSelectedTable(''); }}
                className="text-slate-400 hover:text-white text-2xl"
              >
                &times;
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left: Table selection + Menu */}
              <div>
                {/* Table selection */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-slate-300 mb-2">Select Table</label>
                  <div className="flex gap-2 flex-wrap">
                    {(isAdmin ? tables.filter((t) => t.status === 'free') : tables).map((table) => (
                      <button
                        key={table._id}
                        onClick={() => setSelectedTable(table._id)}
                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                          selectedTable === table._id
                            ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30'
                            : 'bg-slate-800/50 text-slate-400 hover:bg-slate-700/50 border border-transparent'
                        }`}
                      >
                        Table {table.number}
                        {!isAdmin && <span className={`ml-1.5 text-xs ${table.status === 'free' ? 'text-green-400' : 'text-red-400'}`}>({table.status})</span>}
                      </button>
                    ))}
                    {(isAdmin ? tables.filter((t) => t.status === 'free').length === 0 : tables.length === 0) && (
                      <p className="text-slate-500 text-sm">No tables available</p>
                    )}
                  </div>
                </div>

                {/* Menu selection */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Menu Items</label>
                  <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                    {Object.entries(groupedItems).map(([category, items]) => (
                      <div key={category}>
                        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{category}</h4>
                        <div className="space-y-1">
                          {items.map((item) => (
                            <button
                              key={item._id}
                              onClick={() => addToCart(item)}
                              className="w-full flex items-center justify-between bg-slate-800/50 hover:bg-slate-700/50 px-4 py-2.5 rounded-xl text-sm transition-all"
                            >
                              <span className="text-white">{item.name}</span>
                              <span className="text-primary-400 font-medium">₹{item.price}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Cart */}
              <div>
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <MdShoppingCart className="text-primary-400" />
                  Cart ({cart.length} items)
                </h3>

                {cart.length === 0 ? (
                  <p className="text-slate-500 text-center py-8">Select menu items to add</p>
                ) : (
                  <>
                    <div className="space-y-2 mb-4 max-h-60 overflow-y-auto pr-1">
                      {cart.map((item) => (
                        <div key={item.menuItem} className="flex items-center justify-between bg-slate-800/50 px-4 py-2.5 rounded-xl">
                          <div>
                            <p className="text-white text-sm">{item.name}</p>
                            <p className="text-slate-400 text-xs">₹{item.price} each</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => removeFromCart(item.menuItem)}
                              className="w-7 h-7 rounded-lg bg-slate-700 hover:bg-slate-600 text-white flex items-center justify-center text-sm transition-all"
                            >
                              -
                            </button>
                            <span className="text-white font-medium w-5 text-center">{item.quantity}</span>
                            <button
                              onClick={() => addToCart(menuItems.find((m) => m._id === item.menuItem))}
                              className="w-7 h-7 rounded-lg bg-slate-700 hover:bg-slate-600 text-white flex items-center justify-center text-sm transition-all"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between py-3 border-t border-slate-700/50 mb-4">
                      <span className="text-white font-semibold">Total</span>
                      <span className="text-primary-400 font-bold text-lg">₹{getCartTotal()}</span>
                    </div>

                    <button
                      onClick={placeOrder}
                      disabled={!selectedTable}
                      className="w-full bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-primary-500/20 disabled:opacity-50"
                    >
                      Place Order
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Orders List */}
      {orders.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <MdRestaurantMenu className="text-5xl text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400">No orders found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order._id} className="glass rounded-2xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center">
                    <MdTableBar className="text-primary-400 text-xl" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold">
                      Table {order.table?.number} 
                      <span className="text-slate-400 font-normal ml-2">· {order.items?.length} items</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      {new Date(order.createdAt).toLocaleString('en-US', {
                        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                      })}
                    </p>
                    {order.createdBy && (
                      <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1">
                        <MdPerson className="text-xs" />
                        {order.createdBy.name}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[order.status]}`}>
                    {order.status}
                  </span>
                  <span className="text-white font-bold text-lg">₹{order.totalAmount}</span>
                </div>
              </div>

              {/* Items Preview */}
              <details className="mt-3">
                <summary className="text-sm text-slate-400 cursor-pointer hover:text-white transition-colors">View items</summary>
                <div className="mt-2 space-y-1">
                  {order.items?.map((item, i) => (
                    <div key={i} className="flex items-center justify-between text-sm text-slate-300 pl-4">
                      <span>{item.name} <span className="text-slate-500">x{item.quantity}</span></span>
                      <span>₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>
              </details>

              {/* Status buttons */}
              {order.status !== 'Pay' && (
                <div className="flex gap-2 mt-4 pt-4 border-t border-slate-700/50">
                  {statusOptions.map((s) => {
                    const idx = statusOptions.indexOf(order.status);
                    const nextIdx = statusOptions.indexOf(s);
                    if (nextIdx <= idx) return null;
                    return (
                      <button
                        key={s}
                        onClick={() => updateStatus(order._id, s)}
                        className={`px-4 py-1.5 rounded-xl text-sm font-medium transition-all ${
                          s === 'Processing'
                            ? 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30'
                            : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                        }`}
                      >
                        Mark {s}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrderManagement;

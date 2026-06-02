import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { MdAdd, MdEdit, MdDelete, MdSearch, MdClose, MdRestaurantMenu, MdShoppingCart, MdTableBar, MdRemove, MdAddCircleOutline } from 'react-icons/md';

const API = import.meta.env.VITE_API_URL || '/api';

const categories = ['All', 'Starters', 'Main Course', 'Desserts', 'Beverages'];

const emptyItem = { name: '', price: '', category: 'Starters', description: '', image: '' };

const MenuManagement = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [items, setItems] = useState([]);
  const [tables, setTables] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({ ...emptyItem });
  const [cart, setCart] = useState([]);
  const [selectedTable, setSelectedTable] = useState('');
  const [showCartPanel, setShowCartPanel] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [menuRes, tablesRes, ordersRes] = await Promise.all([
        axios.get(`${API}/menu`),
        axios.get(`${API}/tables`),
        axios.get(`${API}/orders`),
      ]);
      setItems(menuRes.data);
      setTables(tablesRes.data);
      setOrders(ordersRes.data);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter((item) => {
    const matchCategory = activeCategory === 'All' || item.category === activeCategory;
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  const openAddModal = () => {
    setEditingItem(null);
    setForm({ ...emptyItem });
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      price: item.price,
      category: item.category,
      description: item.description || '',
      image: item.image || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await axios.put(`${API}/menu/${editingItem._id}`, { ...form, price: Number(form.price) });
        toast.success('Item updated');
      } else {
        await axios.post(`${API}/menu`, { ...form, price: Number(form.price) });
        toast.success('Item added');
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this item?')) return;
    try {
      await axios.delete(`${API}/menu/${id}`);
      toast.success('Item deleted');
      fetchData();
    } catch (err) {
      toast.error('Delete failed');
    }
  };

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
    setShowCartPanel(true);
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

  const getCartTotal = () => cart.reduce((sum, c) => sum + c.price * c.quantity, 0);

  const placeOrder = async () => {
    if (!selectedTable) {
      toast.error('Please select a table');
      return;
    }
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }
    try {
      const activeOrder = orders.find(
        (o) => String(o.table?._id || o.table) === String(selectedTable) && o.status !== 'Pay'
      );
      if (activeOrder) {
        await axios.put(`${API}/orders/${activeOrder._id}/items`, { items: cart });
        toast.success('Items added to existing order!');
      } else {
        await axios.post(`${API}/orders`, {
          table: selectedTable,
          items: cart,
        });
        toast.success('Order placed!');
      }
      setCart([]);
      setSelectedTable('');
      setShowCartPanel(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    }
  };

  const getCategoryColor = (cat) => {
    switch (cat) {
      case 'Starters': return 'bg-amber-500/20 text-amber-400';
      case 'Main Course': return 'bg-blue-500/20 text-blue-400';
      case 'Desserts': return 'bg-pink-500/20 text-pink-400';
      case 'Beverages': return 'bg-green-500/20 text-green-400';
      default: return 'bg-slate-500/20 text-slate-400';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Menu</h1>
          <p className="text-slate-400">{items.length} items in the menu</p>
        </div>
        <div className="flex items-center gap-3">
          {!isAdmin && (
            <button
              onClick={() => setShowCartPanel(!showCartPanel)}
              className="relative flex items-center gap-2 bg-slate-800/50 hover:bg-slate-700/50 text-white px-4 py-2.5 rounded-xl font-medium transition-all border border-slate-700/50"
            >
              <MdShoppingCart className="text-xl" />
              <span>Cart</span>
              {cart.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-primary-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
                  {cart.length}
                </span>
              )}
            </button>
          )}
          {isAdmin && (
            <button
              onClick={openAddModal}
              className="flex items-center gap-2 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-primary-500/20"
            >
              <MdAdd className="text-xl" />
              Add Item
            </button>
          )}
        </div>
      </div>

      {/* Table Selector */}
      {!isAdmin && (
      <div className="mb-4">
        <label className="block text-sm font-medium text-slate-300 mb-2">
          <MdTableBar className="inline mr-1" /> Select Table for Order
        </label>
        <div className="flex gap-2 flex-wrap">
          {tables.map((table) => {
            const hasActiveOrder = orders.some(
              (o) => String(o.table?._id || o.table) === String(table._id) && o.status !== 'Pay'
            );
            return (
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
                {hasActiveOrder && (
                  <span className="ml-1.5 text-xs text-blue-400">(active order)</span>
                )}
                {!hasActiveOrder && (
                  <span className={`ml-1.5 text-xs ${table.status === 'free' ? 'text-green-400' : 'text-red-400'}`}>
                    ({table.status})
                  </span>
                )}
              </button>
            );
          })}
          {tables.length === 0 && (
            <p className="text-slate-500 text-sm">No tables available</p>
          )}
        </div>
      </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex gap-2 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                activeCategory === cat
                  ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30'
                  : 'bg-slate-800/50 text-slate-400 hover:bg-slate-700/50 border border-transparent'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative sm:ml-auto">
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu..."
            className="bg-dark-800 border border-slate-700 rounded-xl py-2 pl-10 pr-4 text-white placeholder-slate-500 focus:outline-none focus:border-primary-500 text-sm w-full sm:w-64"
          />
        </div>
      </div>

      {/* Main Content: Menu Grid + Cart Panel */}
      <div className="flex gap-6">
        {/* Menu Grid */}
        <div className={`flex-1 ${showCartPanel ? 'hidden lg:block' : ''}`}>
          {filteredItems.length === 0 ? (
            <div className="glass rounded-2xl p-12 text-center">
              <MdRestaurantMenu className="text-5xl text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">No items found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredItems.map((item) => (
                <div
                  key={item._id}
                  className="glass rounded-2xl overflow-hidden hover:scale-[1.02] transition-transform duration-300 group"
                >
                  <div className="h-40 bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center overflow-hidden">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <MdRestaurantMenu className="text-5xl text-slate-600" />
                    )}
                  </div>

                  <div className="p-5">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-lg font-semibold text-white">{item.name}</h3>
                      <span className="text-lg font-bold text-primary-400">₹{item.price}</span>
                    </div>
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryColor(item.category)}`}>
                      {item.category}
                    </span>
                    {item.description && (
                      <p className="text-slate-400 text-sm mt-2 line-clamp-2">{item.description}</p>
                    )}

                    <div className="flex gap-2 mt-4 pt-4 border-t border-slate-700/50">
                      {!isAdmin && (
                      <button
                        onClick={() => addToCart(item)}
                        className="flex items-center gap-1 text-sm text-primary-400 hover:text-primary-300 transition-colors"
                      >
                        <MdAddCircleOutline /> Add to Order
                      </button>
                      )}
                      {isAdmin && (
                        <>
                          <button
                            onClick={() => openEditModal(item)}
                            className="flex items-center gap-1 text-sm text-blue-400 hover:text-blue-300 transition-colors"
                          >
                            <MdEdit /> Edit
                          </button>
                          <button
                            onClick={() => handleDelete(item._id)}
                            className="flex items-center gap-1 text-sm text-red-400 hover:text-red-300 transition-colors"
                          >
                            <MdDelete /> Delete
                          </button>
                        </>
          )}
        </div>
      </div>
      )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cart Panel */}
        {!isAdmin && showCartPanel && (
          <div className="w-full lg:w-80 shrink-0">
            <div className="glass rounded-2xl p-5 sticky top-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <MdShoppingCart className="text-primary-400" />
                  Cart ({cart.length})
                </h3>
                <button
                  onClick={() => setShowCartPanel(false)}
                  className="text-slate-400 hover:text-white text-xl lg:hidden"
                >
                  &times;
                </button>
              </div>

              {cart.length === 0 ? (
                <p className="text-slate-500 text-center py-8 text-sm">Click "Add to Order" on menu items</p>
              ) : (
                <>
                  <div className="space-y-2 mb-4 max-h-80 overflow-y-auto pr-1">
                    {cart.map((item) => (
                      <div key={item.menuItem} className="flex items-center justify-between bg-slate-800/50 px-3 py-2 rounded-xl">
                        <div className="min-w-0 flex-1">
                          <p className="text-white text-sm truncate">{item.name}</p>
                          <p className="text-slate-400 text-xs">₹{item.price} each</p>
                        </div>
                        <div className="flex items-center gap-2 ml-2">
                          <button
                            onClick={() => removeFromCart(item.menuItem)}
                            className="w-6 h-6 rounded-lg bg-slate-700 hover:bg-slate-600 text-white flex items-center justify-center text-xs transition-all"
                          >
                            <MdRemove />
                          </button>
                          <span className="text-white font-medium w-4 text-center text-sm">{item.quantity}</span>
                          <button
                            onClick={() => addToCart(items.find((m) => m._id === item.menuItem))}
                            className="w-6 h-6 rounded-lg bg-slate-700 hover:bg-slate-600 text-white flex items-center justify-center text-xs transition-all"
                          >
                            <MdAdd />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between py-3 border-t border-slate-700/50 mb-4">
                    <span className="text-white font-semibold">Total</span>
                    <span className="text-primary-400 font-bold text-lg">₹{getCartTotal()}</span>
                  </div>

                  {selectedTable && (
                    <div className="mb-2">
                      <p className="text-xs text-green-400">
                        Table {tables.find((t) => t._id === selectedTable)?.number} selected
                      </p>
                      {orders.some(
                        (o) => String(o.table?._id || o.table) === String(selectedTable) && o.status !== 'Pay'
                      ) && (
                        <p className="text-xs text-blue-400">Items will be added to existing order</p>
                      )}
                    </div>
                  )}

                  <button
                    onClick={placeOrder}
                    disabled={!selectedTable || cart.length === 0}
                    className="w-full bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-primary-500/20 disabled:opacity-50"
                  >
                    Place Order
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass rounded-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">
                {editingItem ? 'Edit Item' : 'Add New Item'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <MdClose className="text-2xl" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-dark-800 border border-slate-700 rounded-xl py-2.5 px-4 text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                  placeholder="Dish name"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Price (₹)</label>
                  <input
                    type="number"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full bg-dark-800 border border-slate-700 rounded-xl py-2.5 px-4 text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                    placeholder="0"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full bg-dark-800 border border-slate-700 rounded-xl py-2.5 px-4 text-white focus:outline-none focus:border-primary-500 appearance-none"
                  >
                    <option value="Starters">Starters</option>
                    <option value="Main Course">Main Course</option>
                    <option value="Desserts">Desserts</option>
                    <option value="Beverages">Beverages</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full bg-dark-800 border border-slate-700 rounded-xl py-2.5 px-4 text-white placeholder-slate-500 focus:outline-none focus:border-primary-500 resize-none"
                  placeholder="Brief description..."
                  rows={2}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Image URL</label>
                <input
                  type="url"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="w-full bg-dark-800 border border-slate-700 rounded-xl py-2.5 px-4 text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                  placeholder="https://example.com/image.jpg"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-primary-500/20"
              >
                {editingItem ? 'Update Item' : 'Add Item'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MenuManagement;

import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { MdShoppingCart, MdTableBar, MdAttachMoney, MdTrendingUp, MdAccessTime, MdCheckCircle, MdRestaurant, MdPayments, MdPrint } from 'react-icons/md';
import toast from 'react-hot-toast';

const API = import.meta.env.VITE_API_URL || '/api';

const Dashboard = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [stats, setStats] = useState({
    totalOrders: 0,
    tablesOccupied: 0,
    totalRevenue: 0,
    pendingOrders: 0,
    processingOrders: 0,
    payOrders: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [myTables, setMyTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingOrder, setPayingOrder] = useState(null);
  const [paidBill, setPaidBill] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const todayParam = 'today=true';
      const waiterFilter = isAdmin ? '' : `&createdBy=${user._id}`;

      const [ordersRes, tablesRes] = await Promise.all([
        axios.get(`${API}/orders?${todayParam}${waiterFilter}`),
        axios.get(`${API}/tables`),
      ]);

      const orders = ordersRes.data;
      const tables = tablesRes.data;

      const totalRevenue = orders
        .filter((o) => o.status === 'Pay')
        .reduce((sum, o) => sum + o.totalAmount, 0);

      const _myTables = isAdmin ? [] : tables.filter((t) => t.assignedTo?._id === user._id || t.assignedTo === user._id);
      setMyTables(_myTables);

      setStats({
        totalOrders: orders.length,
        tablesOccupied: tables.filter((t) => t.status === 'occupied').length,
        myTablesOccupied: _myTables.filter((t) => t.status === 'occupied').length,
        myTablesTotal: _myTables.length,
        totalRevenue,
        pendingOrders: orders.filter((o) => o.status === 'Pending').length,
        processingOrders: orders.filter((o) => o.status === 'Processing').length,
        payOrders: orders.filter((o) => o.status === 'Pay').length,
      });

      setRecentOrders(orders.slice(0, 5));
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePay = async (orderId, paymentMethod) => {
    try {
      await axios.put(`${API}/billing/${orderId}/pay`, { paymentMethod });
      toast.success(`Payment recorded (${paymentMethod})`);
      const billRes = await axios.get(`${API}/billing/${orderId}`);
      setPaidBill(billRes.data);
      setPayingOrder(null);
      fetchDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed');
    }
  };

  const printReceipt = () => {
    if (!paidBill) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const paymentHtml = paidBill.paymentMethod
      ? `<p style="text-align:right;font-size:11px;color:#666;margin-bottom:10px;">Payment: ${paidBill.paymentMethod}</p>`
      : '';
    printWindow.document.write(`
      <html>
        <head>
          <title>Receipt - Table #${paidBill.tableNumber}</title>
          <style>
            body { font-family: 'Courier New', monospace; padding: 20px; max-width: 400px; margin: 0 auto; color: #000; }
            table { width: 100%; border-collapse: collapse; }
            th, td { padding: 6px 0; text-align: left; }
            th { border-bottom: 1px solid #ccc; font-size: 12px; text-transform: uppercase; }
            td { border-bottom: 1px solid #eee; font-size: 14px; }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            .total { font-size: 18px; font-weight: bold; text-align: right; margin-top: 10px; }
            .header { text-align: center; border-bottom: 2px dashed #ccc; padding-bottom: 10px; margin-bottom: 10px; }
            .footer { text-align: center; border-top: 2px dashed #ccc; padding-top: 10px; margin-top: 10px; font-size: 12px; color: #666; }
            .info { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 10px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;">RestroManager</h2>
            <p style="margin:2px 0;font-size:11px;color:#666;">Restaurant Management System</p>
            <p style="margin:2px 0;font-size:11px;color:#666;">123 Food Street, Kitchen City</p>
          </div>
          <div class="info">
            <div>
              <p><strong>Table:</strong> #${paidBill.tableNumber}</p>
              <p><strong>Order:</strong> #${String(paidBill.orderId).slice(-6)}</p>
            </div>
            <div style="text-align:right;">
              <p>${new Date(paidBill.date).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
              <p style="color:green;font-weight:bold;">PAID</p>
              ${paymentHtml}
          </div>
          )}

          {!isAdmin && paidBill && (
            <div className="mt-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-emerald-400 font-semibold">Payment Successful — Table #{paidBill.tableNumber}</p>
                <p className="text-gray-400 text-sm">Order #{String(paidBill.orderId).slice(-6)} · ₹{paidBill.totalAmount} · {paidBill.paymentMethod}</p>
              </div>
              <button
                onClick={printReceipt}
                className="flex items-center gap-2 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 px-4 py-2 rounded-xl font-medium transition-all"
              >
                <MdPrint /> Print Receipt
              </button>
            </div>
          )}
        </div>
          <table>
            <thead>
              <tr><th>Item</th><th class="text-center">Qty</th><th class="text-right">Price</th><th class="text-right">Total</th></tr>
            </thead>
            <tbody>
              ${paidBill.items.map(item => `
                <tr>
                  <td>${item.name}</td>
                  <td class="text-center">${item.quantity}</td>
                  <td class="text-right">₹${item.price}</td>
                  <td class="text-right">₹${item.subtotal}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="total">Total: ₹${paidBill.totalAmount}</div>
          <div class="footer">
            <p>Thank you for dining with us!</p>
            <p style="color:#999;">Visit again soon</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
  };

  const adminCards = [
    {
      title: 'Total Orders Today',
      value: stats.totalOrders,
      icon: MdShoppingCart,
      gradient: 'from-blue-500 to-blue-600',
      shadow: 'shadow-blue-500/20',
    },
    {
      title: 'Tables Occupied',
      value: `${stats.tablesOccupied}/12`,
      icon: MdTableBar,
      gradient: 'from-amber-500 to-orange-500',
      shadow: 'shadow-amber-500/20',
    },
    {
      title: 'Revenue Today',
      value: `₹${stats.totalRevenue.toLocaleString()}`,
      icon: MdAttachMoney,
      gradient: 'from-emerald-500 to-green-600',
      shadow: 'shadow-emerald-500/20',
    },
    {
      title: 'Pending Orders',
      value: stats.pendingOrders,
      icon: MdTrendingUp,
      gradient: 'from-primary-500 to-primary-600',
      shadow: 'shadow-primary-500/20',
    },
  ];

  const waiterCards = [
    {
      title: 'My Orders Today',
      value: stats.totalOrders,
      icon: MdShoppingCart,
      gradient: 'from-blue-500 to-blue-600',
      shadow: 'shadow-blue-500/20',
    },
    {
      title: 'My Tables',
      value: `${stats.myTablesOccupied}/${stats.myTablesTotal}`,
      icon: MdTableBar,
      gradient: 'from-amber-500 to-orange-500',
      shadow: 'shadow-amber-500/20',
    },
    {
      title: 'Pending',
      value: stats.pendingOrders,
      icon: MdAccessTime,
      gradient: 'from-yellow-500 to-yellow-600',
      shadow: 'shadow-yellow-500/20',
    },
    {
      title: 'Processing',
      value: stats.processingOrders,
      icon: MdRestaurant,
      gradient: 'from-primary-500 to-primary-600',
      shadow: 'shadow-primary-500/20',
    },
  ];

  const statCards = isAdmin ? adminCards : waiterCards;

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return 'bg-yellow-500/20 text-yellow-400';
      case 'Processing': return 'bg-blue-500/20 text-blue-400';
      case 'Pay': return 'bg-green-500/20 text-green-400';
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
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-1">Dashboard</h1>
        <p className="text-slate-400">{isAdmin ? 'Overview of today\'s restaurant activity' : 'View today\'s orders and table status'}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div
              key={i}
              id={`stat-card-${i}`}
              className={`glass rounded-2xl p-6 hover:scale-105 transition-transform duration-300 shadow-lg ${card.shadow}`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${card.gradient} flex items-center justify-center shadow-lg ${card.shadow}`}>
                  <Icon className="text-white text-2xl" />
                </div>
              </div>
              <p className="text-2xl font-bold text-white mb-1">{card.value}</p>
              <p className="text-sm text-slate-400">{card.title}</p>
            </div>
          );
        })}
      </div>

      {/* Order Status Summary + Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order Status (admin) / My Tables (waiter) */}
        <div className="glass rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">
            {isAdmin ? 'Order Status' : 'My Tables'}
          </h2>
          {isAdmin ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MdAccessTime className="text-yellow-400 text-xl" />
                  <span className="text-slate-300">Pending</span>
                </div>
                <span className="bg-yellow-500/20 text-yellow-400 px-3 py-1 rounded-full text-sm font-medium">
                  {stats.pendingOrders}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MdTrendingUp className="text-blue-400 text-xl" />
                  <span className="text-slate-300">Processing</span>
                </div>
                <span className="bg-blue-500/20 text-blue-400 px-3 py-1 rounded-full text-sm font-medium">
                  {stats.processingOrders}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MdCheckCircle className="text-green-400 text-xl" />
                  <span className="text-slate-300">Pay</span>
                </div>
                <span className="bg-green-500/20 text-green-400 px-3 py-1 rounded-full text-sm font-medium">
                  {stats.payOrders}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {myTables.length === 0 ? (
                <p className="text-slate-500 text-center py-6">No tables assigned to you</p>
              ) : (
                myTables.map((t) => (
                  <div key={t._id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${t.status === 'occupied' ? 'bg-red-400' : t.status === 'reserved' ? 'bg-yellow-400' : 'bg-green-400'}`} />
                      <span className="text-slate-300">Table {t.number}</span>
                    </div>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${t.status === 'occupied' ? 'bg-red-500/20 text-red-400' : t.status === 'reserved' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-green-500/20 text-green-400'}`}>
                      {t.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Recent Orders */}
        <div className="glass rounded-2xl p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold text-white mb-4">Recent Orders</h2>
          {recentOrders.length === 0 ? (
            <p className="text-slate-500 text-center py-8">No orders today yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-slate-400 text-xs uppercase border-b border-slate-700/50">
                    <th className="text-left pb-3">Table</th>
                    <th className="text-left pb-3">Items</th>
                    <th className="text-left pb-3">Amount</th>
                    <th className="text-left pb-3">Status</th>
                    {!isAdmin && <th className="text-right pb-3">Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order._id} className="border-b border-slate-700/30">
                      <td className="py-3 text-white font-medium">
                        Table {order.table?.number}
                      </td>
                      <td className="py-3 text-slate-300">
                        {order.items?.length} items
                      </td>
                      <td className="py-3 text-white font-medium">
                        ₹{order.totalAmount}
                      </td>
                      <td className="py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      {!isAdmin && order.status === 'Pay' && !order.isPaid && (
                        <td className="py-3 text-right">
                          <div className="relative inline-block">
                            <button
                              onClick={() => setPayingOrder(payingOrder === order._id ? null : order._id)}
                              className="flex items-center gap-1 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 px-3 py-1.5 rounded-xl text-xs font-medium transition-all"
                            >
                              <MdPayments /> Pay
                            </button>
                            {payingOrder === order._id && (
                              <div className="absolute right-0 top-full mt-2 z-10 glass rounded-xl p-2 flex gap-2 shadow-xl">
                                <button
                                  onClick={() => { handlePay(order._id, 'Cash'); setPayingOrder(null); }}
                                  className="px-3 py-1.5 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 rounded-lg text-xs font-medium transition-all"
                                >
                                  💵 Cash
                                </button>
                                <button
                                  onClick={() => { handlePay(order._id, 'Online'); setPayingOrder(null); }}
                                  className="px-3 py-1.5 bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 rounded-lg text-xs font-medium transition-all"
                                >
                                  💳 Online
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      )}
                      {!isAdmin && (order.status !== 'Pay' || order.isPaid) && (
                        <td className="py-3"></td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

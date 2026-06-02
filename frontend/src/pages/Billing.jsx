import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { MdReceipt, MdPrint, MdCheckCircle, MdTableBar, MdRestaurantMenu, MdPayments } from 'react-icons/md';
import Receipt from '../components/Receipt';

const API = import.meta.env.VITE_API_URL || '/api';

const Billing = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [bill, setBill] = useState(null);
  const [billLoading, setBillLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const receiptRef = useRef();

  useEffect(() => {
    fetchOrders();
  }, [filterStatus]);

  const fetchOrders = async () => {
    try {
      const res = await axios.get(`${API}/orders${filterStatus ? `?status=${filterStatus}` : ''}`);
      setOrders(res.data);
    } catch (err) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const fetchBill = async (orderId) => {
    setSelectedOrderId(orderId);
    setPaymentConfirmed(false);
    setPaymentMethod('');
    setBillLoading(true);
    try {
      const res = await axios.get(`${API}/billing/${orderId}`);
      setBill(res.data);
    } catch (err) {
      toast.error('Failed to load bill');
    } finally {
      setBillLoading(false);
    }
  };

  const markAsPaid = async (orderId) => {
    if (!paymentMethod) {
      toast.error('Please select a payment method');
      return;
    }
    try {
      await axios.put(`${API}/billing/${orderId}/pay`, { paymentMethod });
      toast.success(`Payment recorded (${paymentMethod})`);
      setPaymentMethod('');
      setPaymentConfirmed(false);
      fetchOrders();
      if (selectedOrderId === orderId) {
        fetchBill(orderId);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record payment');
    }
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    const receiptContent = document.getElementById('receipt-content');
    if (receiptContent && printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Receipt - Table #${bill?.tableNumber}</title>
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
            ${receiptContent.outerHTML}
          </body>
        </html>
      `);
      printWindow.document.close();
      setTimeout(() => printWindow.print(), 500);
    }
  };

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
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Billing</h1>
          <p className="text-slate-400">{isAdmin ? 'Generate and manage bills for orders' : 'View order receipts'}</p>
        </div>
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
        {['Pending', 'Processing', 'Pay'].map((s) => (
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Orders List */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-4">Select an Order</h2>
          {orders.length === 0 ? (
            <div className="glass rounded-2xl p-12 text-center">
              <MdRestaurantMenu className="text-5xl text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">No orders found</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {orders.map((order) => (
                <div
                  key={order._id}
                  onClick={() => fetchBill(order._id)}
                  className={`glass rounded-2xl p-4 cursor-pointer transition-all duration-200 hover:scale-[1.01] ${
                    selectedOrderId === order._id
                      ? 'border border-primary-500/40 shadow-lg shadow-primary-500/10'
                      : 'border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">
                        <MdTableBar className="text-primary-400 text-lg" />
                      </div>
                      <div>
                        <p className="text-white font-medium">
                          Table #{order.table?.number}
                          <span className="text-slate-400 font-normal ml-2">· {order.items?.length} items</span>
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(order.createdAt).toLocaleString('en-US', {
                            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-white font-bold">₹{order.totalAmount}</p>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                  {order.isPaid && (
                    <div className="mt-2 flex items-center gap-1 text-green-400 text-xs">
                      <MdCheckCircle /> Paid
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bill Preview */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-4">Receipt</h2>
          {billLoading ? (
            <div className="glass rounded-2xl p-12 flex items-center justify-center">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary-500"></div>
            </div>
          ) : bill ? (
            <div>
              <div ref={receiptRef}>
                <Receipt bill={bill} />
              </div>

              {/* Actions */}
              <div className="flex gap-3 mt-4">
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-2 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-primary-500/20 flex-1 justify-center"
                >
                  <MdPrint className="text-xl" />
                  Print Receipt
                </button>
                {!bill.isPaid && (
                  <div className="space-y-3">
                    {!isAdmin && (
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center gap-1">
                        <MdPayments /> Payment Method
                      </label>
                      <div className="flex gap-3">
                        <button
                          onClick={() => { setPaymentMethod('Cash'); setPaymentConfirmed(false); }}
                          className={`flex-1 px-4 py-3 rounded-xl text-sm font-medium transition-all border ${
                            paymentMethod === 'Cash'
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                              : 'bg-slate-800/50 text-slate-400 hover:bg-slate-700/50 border-slate-700/50'
                          }`}
                        >
                          💵 Cash
                        </button>
                        <button
                          onClick={() => { setPaymentMethod('Online'); setPaymentConfirmed(false); }}
                          className={`flex-1 px-4 py-3 rounded-xl text-sm font-medium transition-all border ${
                            paymentMethod === 'Online'
                              ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                              : 'bg-slate-800/50 text-slate-400 hover:bg-slate-700/50 border-slate-700/50'
                          }`}
                        >
                          💳 Online
                        </button>
                      </div>
                    </div>
                    )}
                    {!paymentConfirmed && paymentMethod && !isAdmin && (
                    <button
                      onClick={() => setPaymentConfirmed(true)}
                      className="w-full flex items-center gap-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-blue-500/20 justify-center"
                    >
                      <MdCheckCircle className="text-xl" />
                      Confirm {paymentMethod}
                    </button>
                    )}
                    {paymentConfirmed && !isAdmin && (
                    <button
                      onClick={() => markAsPaid(selectedOrderId)}
                      className="w-full flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-emerald-500/20 justify-center"
                    >
                      <MdCheckCircle className="text-xl" />
                      Mark Paid — Free Table
                    </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="glass rounded-2xl p-12 text-center">
              <MdReceipt className="text-5xl text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">Select an order to view receipt</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Billing;

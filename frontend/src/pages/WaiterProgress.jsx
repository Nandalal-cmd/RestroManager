import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { MdPerson, MdAssignment, MdAccessTime, MdRestaurant, MdCheckCircle, MdAttachMoney, MdTableBar, MdRefresh } from 'react-icons/md';

const API = import.meta.env.VITE_API_URL || '/api';

const WaiterProgress = () => {
  const [waiters, setWaiters] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await axios.get(`${API}/orders/waiter-stats`);
      setWaiters(res.data);
    } catch (err) {
      toast.error('Failed to load waiter stats');
    } finally {
      setLoading(false);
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
          <h1 className="text-3xl font-bold text-white mb-1">Waiter Performance</h1>
          <p className="text-slate-400">Track today's activity and assigned tables</p>
        </div>
        <button
          onClick={fetchStats}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2.5 rounded-xl font-medium transition-all"
        >
          <MdRefresh className="text-xl" />
          Refresh
        </button>
      </div>

      {waiters.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <MdAssignment className="text-5xl text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400">No waiters found. Add waiters from the Users page.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {waiters.map((waiter) => (
            <div key={waiter._id} className="glass rounded-2xl p-6">
              {/* Waiter Header */}
              <div className="flex items-center gap-4 mb-5 pb-4 border-b border-slate-700/50">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-lg font-bold">
                  {waiter.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{waiter.name}</h2>
                  <p className="text-sm text-slate-400">{waiter.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
                <div className="bg-slate-800/50 rounded-xl p-4 text-center">
                  <MdAssignment className="text-blue-400 text-2xl mx-auto mb-1" />
                  <p className="text-2xl font-bold text-white">{waiter.todayOrders}</p>
                  <p className="text-xs text-slate-400">Today's Orders</p>
                </div>
                <div className="bg-slate-800/50 rounded-xl p-4 text-center">
                  <MdAccessTime className="text-yellow-400 text-2xl mx-auto mb-1" />
                  <p className="text-2xl font-bold text-white">{waiter.pendingOrders}</p>
                  <p className="text-xs text-slate-400">Pending</p>
                </div>
                <div className="bg-slate-800/50 rounded-xl p-4 text-center">
                  <MdRestaurant className="text-blue-400 text-2xl mx-auto mb-1" />
                  <p className="text-2xl font-bold text-white">{waiter.processingOrders}</p>
                  <p className="text-xs text-slate-400">Processing</p>
                </div>
                <div className="bg-slate-800/50 rounded-xl p-4 text-center">
                  <MdCheckCircle className="text-green-400 text-2xl mx-auto mb-1" />
                  <p className="text-2xl font-bold text-white">{waiter.payOrders}</p>
                  <p className="text-xs text-slate-400">Pay</p>
                </div>
              </div>

              {/* Revenue & Tables */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-800/50 rounded-xl p-4 flex items-center gap-3">
                  <MdAttachMoney className="text-emerald-400 text-2xl" />
                  <div>
                    <p className="text-xs text-slate-400">Revenue Collected Today</p>
                    <p className="text-xl font-bold text-white">₹{waiter.totalRevenue.toLocaleString()}</p>
                  </div>
                </div>
                <div className="bg-slate-800/50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <MdTableBar className="text-primary-400" />
                    <span className="text-xs text-slate-400 uppercase tracking-wider">Assigned Tables</span>
                  </div>
                  {waiter.assignedTables?.length === 0 ? (
                    <p className="text-sm text-slate-500">No tables assigned</p>
                  ) : (
                    <div className="flex gap-1.5 flex-wrap">
                      {waiter.assignedTables?.map((t) => (
                        <span
                          key={t._id}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                            t.status === 'occupied'
                              ? 'bg-red-500/20 text-red-400'
                              : 'bg-green-500/20 text-green-400'
                          }`}
                        >
                          T{t.number}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default WaiterProgress;

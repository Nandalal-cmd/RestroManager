import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { MdTableBar, MdRestaurant, MdRefresh, MdAdd, MdDelete, MdClose, MdPerson } from 'react-icons/md';

const API = import.meta.env.VITE_API_URL || '/api';

const TableManagement = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [tables, setTables] = useState([]);
  const [waiters, setWaiters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignTableId, setAssignTableId] = useState(null);
  const [assignWaiterId, setAssignWaiterId] = useState('');
  const [newTableNumber, setNewTableNumber] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [tablesRes, usersRes] = await Promise.all([
        axios.get(`${API}/tables`),
        isAdmin ? axios.get(`${API}/auth/users`) : Promise.resolve(null),
      ]);
      setTables(tablesRes.data);
      if (usersRes) setWaiters(usersRes.data.filter((u) => u.role === 'waiter'));
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (id) => {
    try {
      const res = await axios.put(`${API}/tables/${id}`);
      setTables((prev) =>
        prev.map((t) => (t._id === id ? res.data : t))
      );
      toast.success('Table status updated');
    } catch (err) {
      toast.error('Failed to update table');
    }
  };

  const seedTables = async () => {
    try {
      const force = tables.length > 0;
      await axios.post(`${API}/tables/seed`, { force });
      toast.success('12 tables created!');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Seed failed');
    }
  };

  const addTable = async () => {
    const num = parseInt(newTableNumber);
    if (!num || num < 1 || num > 50) {
      toast.error('Table number must be between 1 and 50');
      return;
    }
    try {
      await axios.post(`${API}/tables`, { number: num });
      toast.success(`Table ${num} added`);
      setShowAddModal(false);
      setNewTableNumber('');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add table');
    }
  };

  const deleteTable = async (id, number) => {
    if (!window.confirm(`Delete Table ${number}?`)) return;
    try {
      await axios.delete(`${API}/tables/${id}`);
      toast.success(`Table ${number} deleted`);
      fetchData();
    } catch (err) {
      toast.error('Failed to delete table');
    }
  };

  const openAssign = (table) => {
    setAssignTableId(table._id);
    setAssignWaiterId(table.assignedTo?._id || '');
    setShowAssignModal(true);
  };

  const assignWaiter = async () => {
    try {
      const res = await axios.put(`${API}/tables/${assignTableId}/assign`, {
        waiterId: assignWaiterId || null,
      });
      setTables((prev) =>
        prev.map((t) => (t._id === assignTableId ? res.data : t))
      );
      toast.success(assignWaiterId ? 'Waiter assigned' : 'Waiter unassigned');
      setShowAssignModal(false);
    } catch (err) {
      toast.error('Failed to assign waiter');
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
          <h1 className="text-3xl font-bold text-white mb-1">Table Management</h1>
          <p className="text-slate-400">
            {tables.filter((t) => t.status === 'occupied').length} of {tables.length} tables occupied
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={fetchData}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2.5 rounded-xl font-medium transition-all"
          >
            <MdRefresh className="text-xl" />
            Refresh
          </button>
          {isAdmin && tables.length === 0 && (
            <button
              onClick={seedTables}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2.5 rounded-xl font-medium transition-all"
            >
              <MdRestaurant className="text-xl" />
              Seed 12
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-primary-500/20"
            >
              <MdAdd className="text-xl" />
              Add Table
            </button>
          )}
        </div>
      </div>

      {tables.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <MdTableBar className="text-5xl text-slate-600 mx-auto mb-4" />
          {isAdmin ? (
            <>
              <p className="text-slate-400 mb-4">No tables found. Seed the database to create 12 tables.</p>
              <button
                onClick={seedTables}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white px-6 py-3 rounded-xl font-medium transition-all shadow-lg shadow-primary-500/20"
              >
                <MdRestaurant className="text-xl" />
                Seed 12 Tables
              </button>
            </>
          ) : (
            <p className="text-slate-400">No tables available. Contact an admin to set up tables.</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {tables.map((table) => (
            <div
              key={table._id}
              className={`glass rounded-2xl p-5 text-center transition-all duration-300 hover:scale-105 ${
                table.status === 'occupied'
                  ? 'border border-red-500/40 shadow-lg shadow-red-500/10'
                  : 'border border-green-500/40 shadow-lg shadow-green-500/10'
              }`}
            >
              <div
                className={`w-14 h-14 rounded-full mx-auto mb-2 flex items-center justify-center text-2xl font-bold cursor-pointer ${
                  table.status === 'occupied'
                    ? 'bg-red-500/20 text-red-400'
                    : 'bg-green-500/20 text-green-400'
                }`}
                onClick={() => toggleStatus(table._id)}
              >
                {table.number}
              </div>
              <h3 className="text-white font-semibold mb-1">Table {table.number}</h3>
              <span
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${
                  table.status === 'occupied'
                    ? 'bg-red-500/20 text-red-400'
                    : 'bg-green-500/20 text-green-400'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${table.status === 'occupied' ? 'bg-red-400 animate-pulse-dot' : 'bg-green-400'}`} />
                {table.status === 'occupied' ? 'Occupied' : 'Free'}
              </span>
              {table.assignedTo && (
                <p className="text-xs text-slate-400 mt-2 flex items-center justify-center gap-1">
                  <MdPerson className="text-primary-400" />
                  {table.assignedTo.name}
                </p>
              )}
              {isAdmin && (
                <div className="mt-2 space-y-1">
                  <button
                    onClick={() => openAssign(table)}
                    className="flex items-center justify-center gap-1 w-full text-xs text-blue-400 hover:text-blue-300 transition-colors py-1"
                  >
                    <MdPerson />
                    {table.assignedTo ? 'Change Waiter' : 'Assign Waiter'}
                  </button>
                  <button
                    onClick={() => deleteTable(table._id, table.number)}
                    className="flex items-center justify-center gap-1 w-full text-xs text-red-400 hover:text-red-300 transition-colors py-1"
                  >
                    <MdDelete /> Remove
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add Table Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass rounded-2xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">Add Table</h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white transition-colors">
                <MdClose className="text-2xl" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Table Number</label>
                <input
                  type="number"
                  value={newTableNumber}
                  onChange={(e) => setNewTableNumber(e.target.value)}
                  className="w-full bg-dark-800 border border-slate-700 rounded-xl py-2.5 px-4 text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                  placeholder="Enter number (1-50)"
                  min="1"
                  max="50"
                  autoFocus
                />
              </div>
              <button
                onClick={addTable}
                className="w-full bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-primary-500/20"
              >
                Add Table
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Waiter Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass rounded-2xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">Assign Waiter</h2>
              <button onClick={() => setShowAssignModal(false)} className="text-slate-400 hover:text-white transition-colors">
                <MdClose className="text-2xl" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Select Waiter</label>
                <select
                  value={assignWaiterId}
                  onChange={(e) => setAssignWaiterId(e.target.value)}
                  className="w-full bg-dark-800 border border-slate-700 rounded-xl py-2.5 px-4 text-white focus:outline-none focus:border-primary-500 appearance-none"
                >
                  <option value="">— Unassigned —</option>
                  {waiters.map((w) => (
                    <option key={w._id} value={w._id}>{w.name} ({w.email})</option>
                  ))}
                </select>
              </div>
              <button
                onClick={assignWaiter}
                className="w-full bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-primary-500/20"
              >
                {assignWaiterId ? 'Assign' : 'Unassign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TableManagement;

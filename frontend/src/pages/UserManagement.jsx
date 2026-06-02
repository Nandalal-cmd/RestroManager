import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { MdPerson, MdPersonAdd, MdDelete, MdClose, MdEmail, MdBadge, MdPeople, MdTableBar } from 'react-icons/md';

const API = import.meta.env.VITE_API_URL || '/api';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignWaiterId, setAssignWaiterId] = useState('');
  const [assignWaiterName, setAssignWaiterName] = useState('');
  const [selectedTables, setSelectedTables] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'waiter' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [usersRes, tablesRes] = await Promise.all([
        axios.get(`${API}/auth/users`),
        axios.get(`${API}/tables`),
      ]);
      setUsers(usersRes.data);
      setTables(tablesRes.data);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (id, name) => {
    if (!window.confirm(`Delete user "${name}"?`)) return;
    try {
      await axios.delete(`${API}/auth/users/${id}`);
      toast.success(`User ${name} deleted`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const addUser = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/auth/register`, form);
      toast.success('User created');
      setShowAddModal(false);
      setForm({ name: '', email: '', password: '', role: 'waiter' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user');
    }
  };

  const openAssign = (waiter) => {
    setAssignWaiterId(waiter._id);
    setAssignWaiterName(waiter.name);
    setSelectedTables(
      tables.filter((t) => t.assignedTo?._id === waiter._id).map((t) => t._id)
    );
    setShowAssignModal(true);
  };

  const toggleTableSelection = (tableId) => {
    setSelectedTables((prev) =>
      prev.includes(tableId)
        ? prev.filter((id) => id !== tableId)
        : [...prev, tableId]
    );
  };

  const saveAssignments = async () => {
    try {
      const currentlyAssigned = tables.filter((t) => t.assignedTo?._id === assignWaiterId);
      const toRemove = currentlyAssigned.filter((t) => !selectedTables.includes(t._id));
      const toAddIds = selectedTables.filter(
        (id) => !currentlyAssigned.some((t) => t._id === id)
      );

      for (const table of toRemove) {
        await axios.put(`${API}/tables/${table._id}/assign`, { waiterId: null });
      }
      for (const tableId of toAddIds) {
        await axios.put(`${API}/tables/${tableId}/assign`, { waiterId: assignWaiterId });
      }

      toast.success('Table assignments updated');
      setShowAssignModal(false);
      fetchData();
    } catch (err) {
      toast.error('Failed to update assignments');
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
          <h1 className="text-3xl font-bold text-white mb-1">User Management</h1>
          <p className="text-slate-400">{users.length} users in the system</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-primary-500/20"
        >
          <MdPersonAdd className="text-xl" />
          Add User
        </button>
      </div>

      {users.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <MdPeople className="text-5xl text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400">No users found</p>
        </div>
      ) : (
        <div className="glass rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-800/50 text-slate-400 text-xs uppercase">
                <th className="text-left p-4">Name</th>
                <th className="text-left p-4">Email</th>
                <th className="text-left p-4">Role</th>
                <th className="text-left p-4">Assigned Tables</th>
                <th className="text-right p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const assignedTables = tables.filter((t) => t.assignedTo?._id === u._id);
                return (
                <tr key={u._id} className="border-t border-slate-700/30 hover:bg-slate-800/30 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      {u.image ? (
                        <img src={`${API.replace('/api', '')}${u.image}`} alt="" className="w-8 h-8 rounded-full object-cover" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                          {u.name?.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <span className="text-white font-medium">{u.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-slate-300">{u.email}</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                      u.role === 'admin' ? 'bg-primary-500/20 text-primary-400' : 'bg-blue-500/20 text-blue-400'
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="p-4">
                    {u.role === 'waiter' ? (
                      <div className="flex gap-1 flex-wrap">
                        {assignedTables.length === 0 ? (
                          <span className="text-xs text-slate-500">—</span>
                        ) : (
                          assignedTables.map((t) => (
                            <span
                              key={t._id}
                              className={`px-2 py-0.5 rounded text-xs font-medium ${
                                t.status === 'occupied'
                                  ? 'bg-red-500/20 text-red-400'
                                  : 'bg-green-500/20 text-green-400'
                              }`}
                            >
                              T{t.number}
                            </span>
                          ))
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">—</span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    {u.role === 'waiter' && (
                      <button
                        onClick={() => openAssign(u)}
                        className="text-blue-400 hover:text-blue-300 transition-colors p-1 mr-1"
                        title="Assign tables"
                      >
                        <MdTableBar className="text-xl" />
                      </button>
                    )}
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => deleteUser(u._id, u.name)}
                        className="text-red-400 hover:text-red-300 transition-colors p-1"
                        title="Delete user"
                      >
                        <MdDelete className="text-xl" />
                      </button>
                    )}
                  </td>
                </tr>
              );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Assign Tables Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass rounded-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">
                Assign Tables — {assignWaiterName}
              </h2>
              <button onClick={() => setShowAssignModal(false)} className="text-slate-400 hover:text-white transition-colors">
                <MdClose className="text-2xl" />
              </button>
            </div>
            <p className="text-sm text-slate-400 mb-4">Select tables to assign to this waiter:</p>
            <div className="grid grid-cols-4 gap-2 mb-6">
              {tables.map((t) => {
                const assignedToThisWaiter = t.assignedTo?._id === assignWaiterId;
                const assignedToOther = t.assignedTo && !assignedToThisWaiter;
                const isSelected = selectedTables.includes(t._id);
                return (
                  <button
                    key={t._id}
                    disabled={assignedToOther}
                    onClick={() => toggleTableSelection(t._id)}
                    className={`p-3 rounded-xl text-center text-sm font-medium transition-all ${
                      assignedToOther
                        ? 'bg-slate-800/30 text-slate-600 cursor-not-allowed'
                        : isSelected
                          ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30'
                          : 'bg-slate-800/50 text-slate-400 hover:bg-slate-700/50 border border-transparent'
                    }`}
                  >
                    <div className="text-lg font-bold">{t.number}</div>
                    <div className="text-[10px] mt-0.5">
                      {assignedToOther ? 'Taken' : isSelected ? 'Selected' : t.status}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setSelectedTables([])}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-medium py-2.5 rounded-xl transition-all"
              >
                Clear All
              </button>
              <button
                onClick={saveAssignments}
                className="flex-1 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white font-semibold py-2.5 rounded-xl transition-all shadow-lg shadow-primary-500/20"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass rounded-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">Add User</h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white transition-colors">
                <MdClose className="text-2xl" />
              </button>
            </div>
            <form onSubmit={addUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Name</label>
                <div className="relative">
                  <MdPerson className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full bg-dark-800 border border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                    placeholder="Full name"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Email</label>
                <div className="relative">
                  <MdEmail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full bg-dark-800 border border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                    placeholder="email@restaurant.com"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Password</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full bg-dark-800 border border-slate-700 rounded-xl py-2.5 px-4 text-white placeholder-slate-500 focus:outline-none focus:border-primary-500"
                  placeholder="Min 6 characters"
                  minLength={6}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Role</label>
                <div className="relative">
                  <MdBadge className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full bg-dark-800 border border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-white focus:outline-none focus:border-primary-500 appearance-none"
                  >
                    <option value="waiter">Waiter</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-primary-500/20"
              >
                Create User
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;

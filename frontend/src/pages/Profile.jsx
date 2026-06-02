import { useState, useRef } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { MdPerson, MdEmail, MdBadge, MdRestaurant, MdCameraAlt } from 'react-icons/md';

const API = import.meta.env.VITE_API_URL || '/api';

const Profile = () => {
  const { user, token } = useAuth();
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef();

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await axios.post(`${API}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      user.image = res.data.image;
      toast.success('Profile photo updated');
    } catch (err) {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const imageUrl = user?.image ? `${API.replace('/api', '')}${user.image}` : null;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-1">Profile</h1>
        <p className="text-slate-400">Your account details</p>
      </div>

      <div className="max-w-2xl">
        <div className="glass rounded-2xl p-8">
          {/* Avatar */}
          <div className="flex items-center gap-5 mb-8 pb-6 border-b border-slate-700/50">
            <div className="relative group">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={user?.name}
                  className="w-20 h-20 rounded-2xl object-cover shadow-lg shadow-primary-500/20"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg shadow-primary-500/20">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
              )}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="absolute inset-0 rounded-2xl bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                {uploading ? (
                  <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-white"></div>
                ) : (
                  <MdCameraAlt className="text-white text-2xl" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">{user?.name}</h2>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-primary-500/20 text-primary-400 mt-1">
                <MdBadge />
                {user?.role?.charAt(0).toUpperCase()}{user?.role?.slice(1)}
              </span>
              <p className="text-xs text-slate-500 mt-1">Hover over photo to change</p>
            </div>
          </div>

          {/* Details */}
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">
                <MdPerson className="text-primary-400 text-xl" />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider">Full Name</p>
                <p className="text-white font-medium">{user?.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">
                <MdEmail className="text-primary-400 text-xl" />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider">Email</p>
                <p className="text-white font-medium">{user?.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">
                <MdBadge className="text-primary-400 text-xl" />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider">Role</p>
                <p className="text-white font-medium capitalize">{user?.role}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">
                <MdRestaurant className="text-primary-400 text-xl" />
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider">System</p>
                <p className="text-white font-medium">RestroManager</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { HiOutlineShieldCheck, HiOutlineClipboardList } from 'react-icons/hi';
import SpatialEnvironment from '../components/spatial/SpatialEnvironment';

const roles = [
  {
    key: 'admin',
    label: 'Admin',
    description: 'Full access to manage events, coordinators, users & analytics',
    icon: HiOutlineShieldCheck,
    placeholder: 'admin@lakshya.com',
  },
  {
    key: 'coordinator',
    label: 'Coordinator',
    description: 'Manage assigned events, participants & scan QR tickets',
    icon: HiOutlineClipboardList,
    placeholder: 'coordinator@lakshya.com',
  },
];

export default function Login() {
  const [selectedRole, setSelectedRole] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRole) return;
    setLoading(true);
    try {
      await login(email, password, selectedRole);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Invalid credentials';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const activeRole = roles.find((r) => r.key === selectedRole);

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden px-4 py-8">
      <SpatialEnvironment variant="auth" />

      <div className="w-full max-w-lg relative z-10 py-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl ti-glass-primary mb-3">
            <img src="/assets/lakshyalogo.ico" alt="Lakshya" className="w-8 h-8 rounded-lg object-contain" />
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              LAKSHYA <span className="text-sky-300">CONTROL</span>
            </h1>
          </div>
          <p className="text-sky-200/75 text-xs font-semibold uppercase tracking-[0.2em]">
            Titanium &amp; Ice Operations Portal
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {roles.map(({ key, label, description, icon: Icon }) => {
            const isSelected = selectedRole === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => { setSelectedRole(key); setEmail(''); setPassword(''); }}
                className={`p-5 rounded-2xl border text-left transition-all duration-200 ${
                  isSelected
                    ? 'ti-glass-primary border-sky-300/60 shadow-lg shadow-sky-500/10 scale-[1.01]'
                    : 'ti-glass-data hover:border-sky-300/35'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center mb-3.5 ${
                    isSelected
                      ? 'bg-gradient-to-br from-sky-300 to-sky-500 text-slate-950'
                      : 'bg-sky-400/10 text-sky-300 border border-sky-300/20'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-white font-bold text-base leading-none">{label}</h2>
                <p className="text-slate-400 text-xs mt-2 leading-relaxed">{description}</p>
              </button>
            );
          })}
        </div>

        {selectedRole && (
          <form onSubmit={handleSubmit} className="ti-glass-primary p-7 sm:p-8 space-y-5">
            <div className="flex justify-center">
              <div className="px-4 py-1.5 rounded-full bg-sky-400/15 border border-sky-300/30 text-sky-200 text-xs font-semibold">
                Authenticating as {activeRole?.label}
              </div>
            </div>

            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-sky-100/90 mb-1.5">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder={activeRole?.placeholder}
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-sky-100/90 mb-1.5">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••••••"
                className="input-field"
              />
            </div>

            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3"
            >
              {loading ? 'Verifying Credentials...' : 'Sign In to Lakshya Control'}
            </button>

            <button
              type="button"
              onClick={() => setSelectedRole(null)}
              className="w-full text-xs font-semibold text-slate-400 hover:text-white transition-colors py-1.5"
            >
              ← Back to roles
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

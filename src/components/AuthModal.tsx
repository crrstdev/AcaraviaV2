import { useEffect, useState } from 'react';
import { LogOut, X } from 'lucide-react';
import { apiFetch, setAuthToken } from '../lib/api';
import type { AuthUser, ServiceCategory } from '../types';

interface AuthModalProps {
  user: AuthUser | null;
  categories: ServiceCategory[];
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
  onLogout: () => void;
  onOpenDashboard: () => void;
}

export function AuthModal({
  user,
  categories,
  onClose,
  onAuthenticated,
  onLogout,
  onOpenDashboard,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'admin'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [regRole, setRegRole] = useState<'customer' | 'talent'>('customer');
  const [city, setCity] = useState('Jakarta');
  const [specialty, setSpecialty] = useState('');
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id || 1);

  const [adminStatus, setAdminStatus] = useState<{
    adminClaimed: boolean;
    envPasscodeConfigured: boolean;
    adminEmail: string | null;
  } | null>(null);
  const [adminName, setAdminName] = useState('Administrator Acaravia');
  const [adminEmail, setAdminEmail] = useState('admin@acaravia.com');
  const [adminPassword, setAdminPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode === 'admin') {
      apiFetch<{ adminClaimed: boolean; envPasscodeConfigured: boolean; adminEmail: string | null }>('/api/auth/admin-status')
        .then(setAdminStatus)
        .catch(() => {});
    }
  }, [mode]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          password,
          phone,
          role: regRole,
          city,
          specialty,
          categoryId,
        }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registrasi gagal');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (adminStatus && !adminStatus.adminClaimed && !adminStatus.envPasscodeConfigured) {
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/claim-admin', {
          method: 'POST',
          body: JSON.stringify({
            name: adminName,
            email: adminEmail,
            password: adminPassword,
          }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
        onClose();
      } else {
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/admin-login', {
          method: 'POST',
          body: JSON.stringify({
            email: adminEmail,
            password: adminPassword,
          }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Autentikasi admin gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Akun ACARAVIA.COM"
        className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden my-8"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <h2 className="font-display text-lg font-semibold text-white">
            {user ? 'Sesi Akun Aktif' : 'Masuk ke ACARAVIA.COM'}
          </h2>
          <button
            type="button"
            aria-label="Tutup modal akun"
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-md border border-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {user ? (
          <div className="p-6 space-y-5">
            <div className="p-4 rounded-lg border border-zinc-800 bg-zinc-900/60">
              <div className="text-xs text-blue-400 uppercase font-mono">{user.role}</div>
              <div className="font-display text-lg font-semibold text-white mt-1">{user.name}</div>
              <div className="text-sm text-zinc-400">{user.email}</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDashboard();
                }}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md cursor-pointer"
              >
                Buka Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-md cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-5">
            <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-900 rounded-lg border border-zinc-800">
              {[
                { id: 'login', label: 'Masuk' },
                { id: 'register', label: 'Daftar' },
                { id: 'admin', label: 'Admin' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode(t.id as typeof mode);
                  }}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === t.id ? 'bg-zinc-950 text-white border border-zinc-700' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {error && (
              <div className="p-3 rounded-md bg-red-950/40 border border-red-900 text-xs text-red-300">
                {error}
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@domain.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="login-password" className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Memverifikasi...' : 'Masuk Sekarang'}
                </button>

                <div className="pt-4 border-t border-zinc-800 space-y-2">
                  <p className="text-xs text-zinc-400">Akun demonstrasi untuk uji cepat:</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEmail('rina@acara.id');
                        setPassword('DemoCustomer123!');
                      }}
                      className="px-3 py-2 text-xs text-zinc-300 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-md cursor-pointer"
                    >
                      Isi Demo Customer
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmail('rafi@acaravia.com');
                        setPassword('DemoTalent123!');
                      }}
                      className="px-3 py-2 text-xs text-zinc-300 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-md cursor-pointer"
                    >
                      Isi Demo Talent
                    </button>
                  </div>
                </div>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRegRole('customer')}
                    className={`py-2 text-xs font-medium rounded-md border cursor-pointer ${
                      regRole === 'customer' ? 'border-blue-500 bg-blue-950/30 text-white' : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    Daftar sebagai Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegRole('talent')}
                    className={`py-2 text-xs font-medium rounded-md border cursor-pointer ${
                      regRole === 'talent' ? 'border-blue-500 bg-blue-950/30 text-white' : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    Daftar sebagai Talent
                  </button>
                </div>

                <div>
                  <label htmlFor="reg-name" className="block text-xs font-medium text-zinc-400 mb-1">Nama Lengkap</label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-email" className="block text-xs font-medium text-zinc-400 mb-1">Email</label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-phone" className="block text-xs font-medium text-zinc-400 mb-1">WhatsApp</label>
                    <input
                      id="reg-phone"
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0812..."
                      className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {regRole === 'talent' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="reg-city" className="block text-xs font-medium text-zinc-400 mb-1">Kota Domisili</label>
                      <input
                        id="reg-city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-cat" className="block text-xs font-medium text-zinc-400 mb-1">Kategori</label>
                      <select
                        id="reg-cat"
                        value={categoryId}
                        onChange={(e) => setCategoryId(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <label htmlFor="reg-spec" className="block text-xs font-medium text-zinc-400 mb-1">Spesialisasi Utama</label>
                      <input
                        id="reg-spec"
                        type="text"
                        value={specialty}
                        onChange={(e) => setSpecialty(e.target.value)}
                        placeholder="Contoh: Aerial FPV & Commercial Video"
                        className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="reg-pass" className="block text-xs font-medium text-zinc-400 mb-1">Password (min 6 karakter)</label>
                  <input
                    id="reg-pass"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Mendaftarkan...' : 'Buat Akun'}
                </button>
              </form>
            )}

            {mode === 'admin' && (
              <form onSubmit={handleAdminSubmit} className="space-y-4">
                {adminStatus && !adminStatus.adminClaimed && !adminStatus.envPasscodeConfigured ? (
                  <>
                    <div className="p-3 rounded-md bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 leading-relaxed">
                      Pengaturan Pertama: Klaim akun Administrator utama platform. Setelah diklaim, rute ini terkunci otomatis.
                    </div>
                    <div>
                      <label htmlFor="admin-name" className="block text-xs font-medium text-zinc-400 mb-1">Nama Admin</label>
                      <input
                        id="admin-name"
                        type="text"
                        required
                        value={adminName}
                        onChange={(e) => setAdminName(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="admin-email" className="block text-xs font-medium text-zinc-400 mb-1">Email Admin</label>
                      <input
                        id="admin-email"
                        type="email"
                        required
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="admin-pass" className="block text-xs font-medium text-zinc-400 mb-1">Password Admin (min 8 karakter)</label>
                      <input
                        id="admin-pass"
                        type="password"
                        required
                        minLength={8}
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md disabled:opacity-50 cursor-pointer"
                    >
                      {loading ? 'Menyimpan...' : 'Klaim & Aktifkan Admin'}
                    </button>
                  </>
                ) : (
                  <>
                    {!adminStatus?.envPasscodeConfigured && (
                      <div>
                        <label htmlFor="admin-login-email" className="block text-xs font-medium text-zinc-400 mb-1">Email Admin</label>
                        <input
                          id="admin-login-email"
                          type="email"
                          required
                          value={adminEmail}
                          onChange={(e) => setAdminEmail(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    )}
                    <div>
                      <label htmlFor="admin-login-pass" className="block text-xs font-medium text-zinc-400 mb-1">
                        {adminStatus?.envPasscodeConfigured ? 'Passcode Admin (Server Env)' : 'Password Admin'}
                      </label>
                      <input
                        id="admin-login-pass"
                        type="password"
                        required
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-md text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md disabled:opacity-50 cursor-pointer"
                    >
                      {loading ? 'Memverifikasi...' : 'Masuk Dashboard Admin'}
                    </button>
                  </>
                )}
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

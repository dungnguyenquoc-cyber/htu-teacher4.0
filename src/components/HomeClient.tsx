'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ModuleConfigItem } from '@/lib/modules';

export interface ClientUser {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
}

interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

function ModuleIcon({ id }: { id: string }) {
  switch (id) {
    case 'policy-assistant':
      return (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
        </svg>
      );
    case 'digital-classroom':
      return (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      );
    case 'lesson-plan':
      return (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      );
    case 'content-creator':
      return (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      );
    case 'work-schedule':
      return (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      );
    default:
      return (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
        </svg>
      );
  }
}

export default function HomeClient({
  initialUser,
  modules,
}: {
  initialUser: ClientUser | null;
  modules: ModuleConfigItem[];
}) {
  const router = useRouter();
  const [user, setUser] = useState<ClientUser | null>(initialUser);


  const [loginOpen, setLoginOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [activeModule, setActiveModule] = useState<ModuleConfigItem | null>(null);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const filteredModules = modules;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.message || 'Đăng nhập thất bại.');
        return;
      }
      setUser(data.user);
      setLoginOpen(false);
      setLoginEmail('');
      setLoginPassword('');
      showToast(`Đăng nhập thành công! Xin chào ${data.user.fullName}.`, 'success');
    } catch {
      setLoginError('Không thể kết nối máy chủ.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegLoading(true);
    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: regName, email: regEmail, password: regPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRegError(data.message || 'Đăng ký thất bại.');
        return;
      }
      setUser(data.user);
      setRegisterOpen(false);
      setRegName('');
      setRegEmail('');
      setRegPassword('');
      showToast(`Đăng ký thành công! Chào mừng ${data.user.fullName}.`, 'success');
    } catch {
      setRegError('Không thể kết nối máy chủ.');
    } finally {
      setRegLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    setUser(null);
    showToast('Đã đăng xuất khỏi hệ thống.', 'info');
  };

  const handleOpenModule = (mod: ModuleConfigItem) => {
    if (mod.id === 'policy-assistant' || mod.id === 'prompt-guide') {
      router.push(mod.route);
      return;
    }
    if (user && mod.v1Status === 'active') {
      router.push(mod.route);
      return;
    }
    setActiveModule(mod);
  };

  const initial = user?.fullName ? user.fullName.trim().charAt(0).toUpperCase() : 'G';
  const isAdmin = user?.roles?.includes('platform_admin');

  return (
    <>
      {/* HEADER */}
      <header className="glass-header sticky top-0 z-40 w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20 gap-4">
            <a href="#" className="flex items-center gap-3 group focus:outline-none">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 flex items-center justify-center shadow-lg shadow-brand-600/25 group-hover:scale-105 transition-transform duration-300 shrink-0">
                <svg className="w-6 h-6 sm:w-7 sm:h-7 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                  <circle cx="12" cy="10" r="1.5" fill="currentColor" />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="font-display font-extrabold text-xl sm:text-2xl tracking-tight text-slate-900 leading-none">
                  HT-<span className="text-brand-600">EduHub</span>
                </span>
                <span className="text-xs sm:text-sm font-medium text-slate-500 mt-1">
                  Kết nối tri thức – Kiến tạo giáo dục số
                </span>
              </div>
            </a>

            <div className="flex items-center gap-2 sm:gap-3">
              {user ? (
                <div className="flex items-center gap-2 sm:gap-3">
                  {isAdmin && (
                    <button
                      onClick={() => router.push('/admin')}
                      className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                    >
                      Quản trị
                    </button>
                  )}
                  <div className="flex items-center gap-2.5 bg-brand-50 border border-brand-200/80 pl-1.5 pr-3.5 py-1.5 rounded-full">
                    <div className="w-8 h-8 rounded-full bg-brand-600 text-white font-bold text-sm flex items-center justify-center shadow-sm">
                      {initial}
                    </div>
                    <div className="hidden sm:flex flex-col leading-tight">
                      <span className="text-[11px] text-slate-500">Xin chào,</span>
                      <span className="text-xs font-bold text-slate-800 max-w-[140px] truncate">{user.fullName}</span>
                    </div>
                    <span className="sm:hidden text-xs font-bold text-slate-800 max-w-[90px] truncate">{user.fullName}</span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 transition-colors"
                  >
                    Đăng xuất
                  </button>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => setLoginOpen(true)}
                    className="px-3.5 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-brand-700 bg-white border border-brand-200 hover:bg-brand-50 hover:border-brand-300 transition-all"
                  >
                    Đăng nhập
                  </button>
                  <button
                    onClick={() => setRegisterOpen(true)}
                    className="px-3.5 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 shadow-md shadow-brand-600/20 transition-all"
                  >
                    Đăng ký
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* MAIN */}
      <main className="flex-grow">
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-brand-900 to-indigo-900 text-white border-b border-brand-800/60 py-7 sm:py-9">
          {/* Modern Subtle Tech Grid & Glow */}
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(147, 197, 253, 0.5) 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-brand-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left max-w-2xl">
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl tracking-tight text-white">
                Nền tảng <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-300 to-brand-300">HT-EduHub</span>
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-brand-100/90 leading-relaxed">
                Kết nối tri thức – Kiến tạo giáo dục số. Tối ưu công tác soạn giảng, tra cứu chính sách, tích hợp Năng lực số và quản lý thời gian cho giáo viên.
              </p>
            </div>

            {/* Digital Transformation & AI Icons */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="flex flex-col items-center gap-1 px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm">
                <svg className="w-6 h-6 text-sky-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span className="text-[11px] font-semibold text-brand-100">Chuyển đổi số</span>
              </div>
              <div className="flex flex-col items-center gap-1 px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm">
                <svg className="w-6 h-6 text-indigo-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span className="text-[11px] font-semibold text-brand-100">Trợ lý AI</span>
              </div>
              <div className="flex flex-col items-center gap-1 px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm">
                <svg className="w-6 h-6 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span className="text-[11px] font-semibold text-brand-100">An toàn số</span>
              </div>
            </div>
          </div>
        </section>

        {/* STATIC CLEAN CARDS (NO FLIP) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="mb-7">
            <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900">
              Không gian làm việc thông minh
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Chọn trợ lý phù hợp để bắt đầu công việc nhanh chóng.
            </p>
          </div>

          {filteredModules.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredModules.map((mod) => (
                <div
                  key={mod.id}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-brand-300 shadow-sm hover:shadow-lg transition-all p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center shadow-md shadow-brand-600/20">
                        <ModuleIcon id={mod.id} />
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                          mod.v1Status === 'coming_soon'
                            ? 'bg-slate-100 text-slate-600 border-slate-200'
                            : 'bg-brand-50 text-brand-700 border-brand-100'
                        }`}
                      >
                        {mod.badge}
                      </span>
                    </div>

                    <h3 className="font-display font-bold text-lg text-slate-900 leading-snug mb-1.5">
                      {mod.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                      {mod.shortDesc}
                    </p>

                    <ul className="space-y-1.5 mb-5">
                      {mod.features.slice(0, 2).map((f, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenModule(mod)}
                    className={`w-full py-2.5 px-4 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
                      mod.v1Status === 'coming_soon'
                        ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        : 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm'
                    }`}
                  >
                    <span>{mod.v1Status === 'coming_soon' ? 'Xem thông tin (V2)' : 'Truy cập ngay'}</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-slate-600 font-medium">Không tìm thấy trợ lý phù hợp với từ khóa của bạn.</p>
            </div>
          )}
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-brand-500" />
              <span className="font-semibold text-white tracking-wide">Copyright@HT-EduHub</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs sm:text-sm">
              <span className="text-slate-300 font-medium">Nguyễn Quốc Dũng</span>
              <span className="hidden sm:inline text-slate-600">|</span>
              <a href="tel:0946582194" className="text-brand-300 hover:text-white transition-colors font-medium">
                0946582194
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* LOGIN MODAL */}
      {loginOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
          onClick={() => setLoginOpen(false)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 sm:p-8 relative animate-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setLoginOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              aria-label="Đóng"
            >
              ✕
            </button>
            <div className="mb-6">
              <span className="inline-block px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold mb-2">HT-EduHub</span>
              <h3 className="font-display font-bold text-2xl text-slate-900">Đăng nhập tài khoản</h3>
              <p className="text-sm text-slate-500 mt-1">Chào mừng thầy cô quay trở lại hệ thống.</p>
            </div>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="giaovien@ht-eduhub.edu.vn"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Mật khẩu</label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none text-sm"
                />
              </div>
              {loginError && <p className="text-xs text-red-600">{loginError}</p>}
              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-semibold text-sm shadow-lg shadow-brand-600/25 transition-all"
              >
                {loginLoading ? 'Đang xử lý...' : 'Đăng nhập'}
              </button>
            </form>
            <p className="text-center text-xs text-slate-500 mt-5">
              Chưa có tài khoản?{' '}
              <button
                type="button"
                onClick={() => {
                  setLoginOpen(false);
                  setRegisterOpen(true);
                }}
                className="text-brand-600 font-semibold hover:underline"
              >
                Đăng ký ngay
              </button>
            </p>
          </div>
        </div>
      )}

      {/* REGISTER MODAL */}
      {registerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
          onClick={() => setRegisterOpen(false)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 sm:p-8 relative animate-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setRegisterOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              aria-label="Đóng"
            >
              ✕
            </button>
            <div className="mb-6">
              <span className="inline-block px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold mb-2">Thành viên mới</span>
              <h3 className="font-display font-bold text-2xl text-slate-900">Đăng ký HT-EduHub</h3>
              <p className="text-sm text-slate-500 mt-1">Tạo tài khoản để sử dụng trọn bộ trợ lý giáo dục số.</p>
            </div>
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Họ và tên giáo viên</label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="VD: Cô Nguyễn Thu Hà"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="thuha@truonghoc.edu.vn"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Mật khẩu</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none text-sm"
                />
              </div>
              {regError && <p className="text-xs text-red-600">{regError}</p>}
              <button
                type="submit"
                disabled={regLoading}
                className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-semibold text-sm shadow-lg shadow-brand-600/25 transition-all"
              >
                {regLoading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}
              </button>
            </form>
            <p className="text-center text-xs text-slate-500 mt-5">
              Đã có tài khoản?{' '}
              <button
                type="button"
                onClick={() => {
                  setRegisterOpen(false);
                  setLoginOpen(true);
                }}
                className="text-brand-600 font-semibold hover:underline"
              >
                Đăng nhập
              </button>
            </p>
          </div>
        </div>
      )}

      {/* WORKSPACE PREVIEW MODAL */}
      {activeModule && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          onClick={() => setActiveModule(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden relative animate-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-brand-700 to-brand-600 px-6 py-5 flex items-center justify-between text-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                  <ModuleIcon id={activeModule.id} />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg sm:text-xl leading-tight">{activeModule.title}</h3>
                  <p className="text-xs text-brand-100 font-mono mt-0.5">Route: {activeModule.route}</p>
                </div>
              </div>
              <button
                onClick={() => setActiveModule(null)}
                className="text-white/80 hover:text-white p-1.5 rounded-xl hover:bg-white/15"
              >
                ✕
              </button>
            </div>
            <div className="p-6 sm:p-8">
              {!user && activeModule.v1Status !== 'coming_soon' && (
                <div className="mb-5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm flex items-center justify-between gap-3">
                  <span>Vui lòng đăng nhập để sử dụng phân hệ này và lưu dữ liệu cá nhân.</span>
                  <button
                    onClick={() => {
                      setActiveModule(null);
                      setLoginOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold text-xs shrink-0 hover:bg-amber-700"
                  >
                    Đăng nhập
                  </button>
                </div>
              )}

              <p className="text-slate-600 text-sm sm:text-base mb-5">{activeModule.shortDesc}</p>

              <div className="flex flex-wrap gap-2">
                {activeModule.features.map((feat, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 border border-brand-200 text-xs font-medium text-slate-700"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                    {feat}
                  </span>
                ))}
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setActiveModule(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOASTS */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => {
          const colors = {
            success: 'bg-emerald-600 text-white',
            error: 'bg-red-600 text-white',
            info: 'bg-slate-900 text-white',
          };
          return (
            <div
              key={t.id}
              className={`pointer-events-auto px-4 py-3 rounded-2xl shadow-xl text-sm font-medium animate-modal ${colors[t.type]}`}
            >
              {t.message}
            </div>
          );
        })}
      </div>
    </>
  );
}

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
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
        </svg>
      );
    case 'digital-classroom':
      return (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      );
    case 'lesson-plan':
      return (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      );
    case 'content-creator':
      return (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      );
    case 'work-schedule':
      return (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      );
    default:
      return (
        <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
  const [searchQuery, setSearchQuery] = useState('');
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [allFlipped, setAllFlipped] = useState(false);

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

  const filteredModules = modules.filter((m) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      m.title.toLowerCase().includes(q) ||
      m.shortDesc.toLowerCase().includes(q) ||
      m.badge.toLowerCase().includes(q)
    );
  });

  const toggleCard = (id: string) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleFlipAll = () => {
    const next = !allFlipped;
    setAllFlipped(next);
    const updated: Record<string, boolean> = {};
    modules.forEach((m) => {
      updated[m.id] = next;
    });
    setFlippedIds(updated);
  };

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

  const initial = user?.fullName ? user.fullName.trim().charAt(0).toUpperCase() : 'G';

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
                  HT-Tech<span className="text-brand-600">4.0</span>
                </span>
                <span className="text-xs sm:text-sm font-medium text-slate-500 mt-1">
                  Giáo viên làm chủ công nghệ...
                </span>
              </div>
            </a>

            <div className="flex items-center gap-2 sm:gap-3">
              {user ? (
                <div className="flex items-center gap-2 sm:gap-3">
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
        <section className="hero-bg border-b border-brand-100/80 py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-brand-200 shadow-sm text-brand-700 text-xs sm:text-sm font-semibold mb-4">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-600" />
              </span>
              6 Trợ lý thông minh sẵn sàng hỗ trợ
            </div>

            <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl text-slate-900 tracking-tight">
              Nền tảng <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-700 to-brand-500">Giáo viên 4.0</span>
            </h1>

            <p className="mt-3 max-w-2xl mx-auto text-sm sm:text-base text-slate-600 leading-relaxed">
              Hệ sinh thái trợ lý số toàn diện giúp thầy cô tối ưu hóa công tác soạn giảng, quản lý thời gian và nâng cao hiệu suất chuyên môn trong kỷ nguyên chuyển đổi số.
            </p>

            <div className="mt-7 max-w-md mx-auto relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm nhanh trợ lý hoặc chức năng..."
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-brand-200 text-sm text-slate-800 placeholder-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-all"
              />
            </div>
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-8">
            <div>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900">
                Không gian làm việc thông minh
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Chạm vào từng thẻ Flash để lật xem chi tiết tính năng và truy cập công cụ.
              </p>
            </div>
            <button
              onClick={toggleFlipAll}
              className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-medium text-slate-700 hover:border-brand-300 hover:text-brand-700 shadow-sm transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>{allFlipped ? 'Úp tất cả thẻ' : 'Lật tất cả thẻ'}</span>
            </button>
          </div>

          {filteredModules.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {filteredModules.map((mod) => {
                const isFlipped = !!flippedIds[mod.id];
                return (
                  <div
                    key={mod.id}
                    className={`flashcard-scene ${isFlipped ? 'is-flipped' : ''}`}
                    onClick={() => toggleCard(mod.id)}
                  >
                    <div className="flashcard-inner">
                      {/* FRONT */}
                      <div className="flashcard-face flashcard-front p-6 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-5">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center shadow-lg shadow-brand-600/20">
                              <ModuleIcon id={mod.id} />
                            </div>
                            <span className="px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold border border-brand-100">
                              {mod.badge}
                            </span>
                          </div>
                          <h3 className="font-display font-bold text-lg sm:text-xl text-slate-900 leading-snug mb-2">
                            {mod.title}
                          </h3>
                          <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                            {mod.shortDesc}
                          </p>
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-brand-600">
                          <span className="flex items-center gap-1.5">
                            Chạm để xem chi tiết
                          </span>
                          <span className="w-7 h-7 rounded-full bg-brand-50 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                            </svg>
                          </span>
                        </div>
                      </div>

                      {/* BACK */}
                      <div className="flashcard-face flashcard-back p-6 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-semibold uppercase tracking-wider text-brand-200">
                              Tính năng nổi bật
                            </span>
                            <span className="text-xs text-white/75">Lật lại</span>
                          </div>
                          <h4 className="font-display font-bold text-lg text-white mb-3 leading-snug">
                            {mod.title}
                          </h4>
                          <ul className="space-y-2 text-xs sm:text-sm text-brand-50">
                            {mod.features.map((f, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <svg className="w-4 h-4 text-brand-300 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                </svg>
                                <span>{f}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="pt-4">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (user && mod.v1Status === 'active') {
                                router.push(mod.route);
                              } else {
                                setActiveModule(mod);
                              }
                            }}
                            className="w-full py-2.5 px-4 rounded-xl bg-white text-brand-700 hover:bg-brand-50 font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2"
                          >
                            <span>{mod.v1Status === 'coming_soon' ? 'Xem thông tin (V2)' : 'Truy cập ngay'}</span>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-brand-500" />
              <span className="font-semibold text-white tracking-wide">Copyright@HT-techer4.0</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              <div className="flex items-center gap-2 text-slate-200 font-medium">
                <span>Nguyễn Quốc Dũng</span>
              </div>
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
              <span className="inline-block px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold mb-2">HT-Tech4.0</span>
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
                  placeholder="giaovien@httech40.edu.vn"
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
              <h3 className="font-display font-bold text-2xl text-slate-900">Đăng ký Giáo viên 4.0</h3>
              <p className="text-sm text-slate-500 mt-1">Tạo tài khoản để lưu kế hoạch dạy học, câu hỏi và lịch làm việc.</p>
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
              {!user && (
                <div className="mb-5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm flex items-center justify-between gap-3">
                  <span>Bạn đang xem trước ở chế độ Khách. Đăng nhập để lưu dữ liệu cá nhân.</span>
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

              <div className="rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/50 p-5">
                <div className="text-brand-700 font-semibold text-sm mb-2">
                  {activeModule.v1Status === 'coming_soon'
                    ? 'Phân hệ dự kiến mở rộng ở Giai đoạn 2 (V2)'
                    : 'Sẵn sàng triển khai tính năng chi tiết (Milestone S3 - S6)'}
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  Định danh mô-đun: <code className="px-1.5 py-0.5 rounded bg-white border border-brand-200 text-brand-700 font-mono">{activeModule.id}</code>
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeModule.features.map((feat, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-brand-200 text-xs font-medium text-slate-700"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                      {feat}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setActiveModule(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
                >
                  Đóng xem trước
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

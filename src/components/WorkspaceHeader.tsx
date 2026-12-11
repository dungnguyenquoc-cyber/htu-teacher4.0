'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ClientUser } from './HomeClient';

const NAV_ITEMS = [
  { href: '/tro-ly-chinh-sach', label: 'Chính sách' },
  { href: '/ky-thuat-prompt', label: 'Kỹ thuật Prompt' },
  { href: '/hoi-dap-ai', label: 'Hỏi đáp AI' },
  { href: '/ke-hoach-day-hoc', label: 'Kế hoạch PL III/IV' },
  { href: '/soan-thao-noi-dung', label: 'Câu hỏi & Đề' },
  { href: '/lich-lam-viec', label: 'Lịch & Công việc' },
];

export default function WorkspaceHeader({ user }: { user: ClientUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const isAdmin = user.roles?.includes('platform_admin');

  const handleLogout = async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  return (
    <header className="glass-header sticky top-0 z-40 w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 flex items-center justify-center text-white font-bold shadow-sm">
                HT
              </div>
              <span className="font-display font-extrabold text-lg text-slate-900 hidden sm:inline">
                HT-<span className="text-brand-600">EduHub</span>
              </span>
            </Link>

            <nav className="flex items-center gap-1 overflow-x-auto py-1">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-brand-50 hover:text-brand-700'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              {isAdmin && (
                <Link
                  href="/admin"
                  className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                    pathname === '/admin'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Quản trị
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline text-xs font-semibold text-slate-700 bg-brand-50 border border-brand-200 px-3 py-1.5 rounded-full max-w-[160px] truncate">
              {user.fullName}
            </span>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-red-600 hover:bg-red-50 transition-colors"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

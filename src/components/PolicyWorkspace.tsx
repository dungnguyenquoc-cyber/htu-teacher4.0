'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import WorkspaceHeader from './WorkspaceHeader';
import type { ClientUser } from './HomeClient';

interface PolicyItem {
  id: string;
  code: string;
  docNumber: string;
  title: string;
  issuer: string;
  issuedDate?: string | null;
  summary: string;
  downloadUrl: string;
}

export default function PolicyWorkspace({ user }: { user: ClientUser | null }) {
  const [policies, setPolicies] = useState<PolicyItem[]>([]);
  const [selected, setSelected] = useState<PolicyItem | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetch('/api/v1/policies')
      .then((r) => r.json())
      .then((d) => {
        const list: PolicyItem[] = d.policies || [];
        setPolicies(list);
        if (list.length > 0) setSelected(list[0]);
      })
      .catch(() => {});
  }, []);

  const filtered = policies.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.docNumber.toLowerCase().includes(q) ||
      p.title.toLowerCase().includes(q) ||
      p.summary.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {user ? (
        <WorkspaceHeader user={user} />
      ) : (
        <header className="glass-header sticky top-0 z-40 w-full">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-display font-extrabold text-lg text-slate-900">
              <span className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center text-sm">HT</span>
              <span>HT-<span className="text-brand-600">EduHub</span></span>
            </Link>
            <Link href="/" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
              Trang chủ / Đăng nhập
            </Link>
          </div>
        </header>
      )}

      <div className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Policy List */}
        <aside className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <h1 className="font-display font-bold text-lg text-slate-900">Trợ lý Chính sách Giáo dục</h1>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm số hiệu hoặc tên văn bản..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />

          <div className="space-y-2 max-h-[520px] overflow-y-auto">
            {filtered.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelected(p)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                  selected?.id === p.id
                    ? 'bg-brand-50 border-brand-300'
                    : 'bg-slate-50 border-slate-200 hover:border-brand-200'
                }`}
              >
                <div className="text-xs font-bold text-brand-700">{p.docNumber}</div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5 line-clamp-2">{p.title}</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {p.issuer} {p.issuedDate ? `· ${p.issuedDate}` : ''}
                </div>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-6">Chưa có văn bản chính sách phù hợp.</p>
            )}
          </div>
        </aside>

        {/* Right: Download + Summary Only (no inline PDF viewer) */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6">
          {selected ? (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-100">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-bold mb-2">
                    {selected.docNumber}
                  </span>
                  <h2 className="font-display font-bold text-xl text-slate-900 leading-snug">
                    {selected.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Cơ quan ban hành: <strong>{selected.issuer}</strong>
                    {selected.issuedDate ? ` · Ngày ban hành: ${selected.issuedDate}` : ''}
                  </p>
                </div>

                <a
                  href={selected.downloadUrl}
                  download
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm shrink-0 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>Tải văn bản gốc</span>
                </a>
              </div>

              <div>
                <h3 className="font-display font-bold text-base text-slate-900 mb-3">
                  Nội dung tóm tắt chính sách
                </h3>
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {selected.summary}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-20 text-center text-sm text-slate-400">
              Chọn một chính sách bên trái để xem tóm tắt và tải về văn bản gốc.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

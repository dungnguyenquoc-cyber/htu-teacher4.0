'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import WorkspaceHeader from './WorkspaceHeader';
import type { ClientUser } from './HomeClient';

interface PolicySummaryJson {
  keyPoints?: string[];
  checklist?: { id: string; text: string }[];
  faqs?: { question: string; answer: string }[];
}

interface PolicyItem {
  id: string;
  code: string;
  docNumber: string;
  title: string;
  issuer: string;
  issuedDate?: string | null;
  workGroups?: string[] | null;
  badgeColor?: string;
  summary: string;
  summaryJson?: PolicySummaryJson | null;
  downloadUrl: string;
}

interface IndicatorItem {
  id: string;
  code: string;
  domain: string;
  component: string;
  description: string;
  level: string;
  requirement: string;
}

const FILTER_CHIPS = ['Tất cả', 'Soạn giáo án', 'Chủ nhiệm', 'Chuyển đổi số'] as const;

const BADGE_STYLE_MAP: Record<string, string> = {
  blue: 'bg-blue-100 text-blue-800 border-blue-200',
  emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  amber: 'bg-amber-100 text-amber-800 border-amber-200',
  purple: 'bg-purple-100 text-purple-800 border-purple-200',
  rose: 'bg-rose-100 text-rose-800 border-rose-200',
};

function renderBoldText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function PolicyWorkspace({ user }: { user: ClientUser | null }) {
  const [activeTab, setActiveTab] = useState<'policies' | 'nls' | 'atm'>('policies');
  const [detailTab, setDetailTab] = useState<'summary' | 'faq'>('summary');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null);

  const [policies, setPolicies] = useState<PolicyItem[]>([]);
  const [selected, setSelected] = useState<PolicyItem | null>(null);
  const [query, setQuery] = useState('');
  const [chipFilter, setChipFilter] = useState<string>('Tất cả');
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  const [nlsList, setNlsList] = useState<IndicatorItem[]>([]);
  const [atmList, setAtmList] = useState<IndicatorItem[]>([]);
  const [nlsTier, setNlsTier] = useState<'ALL' | 'TC' | 'NC'>('ALL');
  const [nlsDomain, setNlsDomain] = useState('');
  const [indQuery, setIndQuery] = useState('');

  useEffect(() => {
    fetch('/api/v1/policies')
      .then((r) => r.json())
      .then((d) => {
        const list: PolicyItem[] = d.policies || [];
        setPolicies(list);
        if (list.length > 0) setSelected(list[0]);
      })
      .catch(() => {});

    fetch('/api/v1/indicators')
      .then((r) => r.json())
      .then((d) => {
        setNlsList(d.nls || []);
        setAtmList(d.atm || []);
      })
      .catch(() => {});
  }, []);

  // Load checklist state when selected policy changes
  useEffect(() => {
    if (!selected) return;
    setOpenFaqIdx(null);
    if (user) {
      fetch(`/api/v1/policies/${selected.id}/checklist`)
        .then((r) => (r.ok ? r.json() : { checkedItems: [] }))
        .then((d) => setCheckedIds(Array.isArray(d.checkedItems) ? d.checkedItems : []))
        .catch(() => setCheckedIds([]));
    } else {
      try {
        const saved = localStorage.getItem(`ht_eduhub_policy_check_${selected.id}`);
        setCheckedIds(saved ? JSON.parse(saved) : []);
      } catch {
        setCheckedIds([]);
      }
    }
  }, [selected?.id, user]);

  const toggleChecklistItem = async (itemId: string) => {
    if (!selected) return;
    const next = checkedIds.includes(itemId)
      ? checkedIds.filter((x) => x !== itemId)
      : [...checkedIds, itemId];
    setCheckedIds(next);

    if (user) {
      await fetch(`/api/v1/policies/${selected.id}/checklist`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkedItems: next }),
      }).catch(() => {});
    } else {
      try {
        localStorage.setItem(`ht_eduhub_policy_check_${selected.id}`, JSON.stringify(next));
      } catch {}
    }
  };

  const filteredPolicies = policies.filter((p) => {
    const wg = Array.isArray(p.workGroups) ? p.workGroups : [];
    if (chipFilter !== 'Tất cả' && !wg.includes(chipFilter)) return false;

    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.docNumber.toLowerCase().includes(q) ||
      p.title.toLowerCase().includes(q) ||
      p.summary.toLowerCase().includes(q)
    );
  });

  const nlsDomains = useMemo(() => Array.from(new Set(nlsList.map((i) => i.domain))), [nlsList]);

  const filteredNls = useMemo(() => {
    const q = indQuery.trim().toLowerCase();
    return nlsList.filter((i) => {
      if (nlsTier === 'TC' && !i.code.includes('.TC')) return false;
      if (nlsTier === 'NC' && !i.code.includes('.NC')) return false;
      if (nlsDomain && i.domain !== nlsDomain) return false;
      if (q) {
        return (
          i.code.toLowerCase().includes(q) ||
          i.component.toLowerCase().includes(q) ||
          i.requirement.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [nlsList, nlsTier, nlsDomain, indQuery]);

  const filteredAtm = useMemo(() => {
    const q = indQuery.trim().toLowerCase();
    if (!q) return atmList;
    return atmList.filter(
      (i) =>
        i.code.toLowerCase().includes(q) ||
        i.domain.toLowerCase().includes(q) ||
        i.requirement.toLowerCase().includes(q)
    );
  }, [atmList, indQuery]);

  const keyPoints =
    selected?.summaryJson?.keyPoints && selected.summaryJson.keyPoints.length > 0
      ? selected.summaryJson.keyPoints
      : selected?.summary
      ? selected.summary.split('\n').filter(Boolean)
      : [];
  const checklist = selected?.summaryJson?.checklist || [];
  const faqs = selected?.summaryJson?.faqs || [];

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

      <div className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        {/* Top Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-4">
          <div>
            <h1 className="font-display font-bold text-lg sm:text-xl text-slate-900">Trợ lý Chính sách & Bảng mã Chỉ báo</h1>
            <p className="text-xs text-slate-500">Tra cứu văn bản chính sách, việc cần làm, bảng mã NLS (TC & NC) và An toàn mạng.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab('policies')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'policies' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-brand-50'
              }`}
            >
              Văn bản chính sách ({policies.length})
            </button>
            <button
              onClick={() => setActiveTab('nls')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'nls' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-brand-50'
              }`}
            >
              Mã NLS (TC & NC) ({nlsList.length})
            </button>
            <button
              onClick={() => setActiveTab('atm')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'atm' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-brand-50'
              }`}
            >
              An toàn mạng ({atmList.length})
            </button>
          </div>
        </div>

        {/* TAB 1: POLICIES */}
        {activeTab === 'policies' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Left Column: Search + Filter Chips + Policy Cards */}
            <aside className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-4 space-y-3 h-fit">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm số hiệu hoặc tên văn bản..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />

              {/* Filter Chips */}
              <div className="flex flex-wrap gap-1.5">
                {FILTER_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    onClick={() => setChipFilter(chip)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                      chipFilter === chip
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-brand-50'
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <div className="space-y-2 max-h-[480px] overflow-y-auto pr-0.5">
                {filteredPolicies.map((p) => {
                  const badgeClass = BADGE_STYLE_MAP[p.badgeColor || 'blue'] || BADGE_STYLE_MAP.blue;
                  const groups = Array.isArray(p.workGroups) ? p.workGroups : [];
                  return (
                    <button
                      key={p.id}
                      onClick={() => setSelected(p)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors ${
                        selected?.id === p.id
                          ? 'bg-brand-50 border-brand-300'
                          : 'bg-slate-50 border-slate-200 hover:border-brand-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-xs font-bold text-brand-700">{p.docNumber}</span>
                        <div className="flex flex-wrap gap-1">
                          {groups.map((g) => (
                            <span key={g} className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeClass}`}>
                              {g}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="text-sm font-semibold text-slate-900 mt-1 line-clamp-2">{p.title}</div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        {p.issuer} {p.issuedDate ? `· ${p.issuedDate}` : ''}
                      </div>
                    </button>
                  );
                })}
                {filteredPolicies.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-6">Không có văn bản phù hợp bộ lọc.</p>
                )}
              </div>
            </aside>

            {/* Right Column: Header + 2 Sub-tabs */}
            <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
              {selected ? (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                    <div>
                      <span className="inline-block px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-bold mb-2">
                        {selected.docNumber}
                      </span>
                      <h2 className="font-display font-bold text-lg sm:text-xl text-slate-900 leading-snug">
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
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm shrink-0 transition-colors"
                    >
                      Tải văn bản gốc
                    </a>
                  </div>

                  {/* 2 Sub-tabs */}
                  <div className="flex gap-2 border-b border-slate-200 pb-2">
                    <button
                      onClick={() => setDetailTab('summary')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                        detailTab === 'summary'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      Tóm tắt & Việc cần làm
                    </button>
                    <button
                      onClick={() => setDetailTab('faq')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                        detailTab === 'faq'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      Hỏi đáp & Prompt mẫu (0 Token) ({faqs.length})
                    </button>
                  </div>

                  {detailTab === 'summary' ? (
                    <div className="space-y-5">
                      {/* Key points (Read in 30s) */}
                      <div className="p-4 rounded-2xl bg-brand-50/50 border border-brand-100 space-y-2.5">
                        <h3 className="font-display font-bold text-sm text-brand-900">
                          Điểm cốt lõi (Đọc 30 giây)
                        </h3>
                        <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                          {keyPoints.map((kp, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-brand-600 mt-2 shrink-0" />
                              <span>{renderBoldText(kp)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Teacher Checklist */}
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <h3 className="font-display font-bold text-sm text-slate-900">
                            Checklist giáo viên cần làm
                          </h3>
                          <span className="text-[11px] text-slate-500">
                            Đã xong {checkedIds.length}/{checklist.length}
                          </span>
                        </div>
                        {checklist.length > 0 ? (
                          <div className="space-y-2">
                            {checklist.map((item) => {
                              const checked = checkedIds.includes(item.id);
                              return (
                                <label
                                  key={item.id}
                                  className="flex items-start gap-2.5 p-2 rounded-xl bg-white border border-slate-200 cursor-pointer hover:border-brand-300 text-xs sm:text-sm"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleChecklistItem(item.id)}
                                    className="mt-0.5"
                                  />
                                  <span className={checked ? 'line-through text-slate-400' : 'text-slate-800'}>
                                    {item.text}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400">Chưa có danh sách việc cần làm cho văn bản này.</p>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* Sub-tab 2: FAQ Accordion (0 Token) */
                    <div className="space-y-2.5">
                      {faqs.length > 0 ? (
                        faqs.map((faq, idx) => {
                          const isOpen = openFaqIdx === idx;
                          return (
                            <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                              <button
                                onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                                className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-slate-900 hover:bg-slate-100"
                              >
                                <span>{faq.question}</span>
                                <span className="text-brand-600 shrink-0">{isOpen ? '−' : '+'}</span>
                              </button>
                              {isOpen && (
                                <div className="px-4 pb-3.5 pt-1 text-xs sm:text-sm text-slate-700 bg-white border-t border-slate-100 leading-relaxed">
                                  {faq.answer}
                                </div>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-xs text-slate-400 py-6 text-center">
                          Chưa có câu hỏi thường gặp cho văn bản này.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-20 text-center text-sm text-slate-400">
                  Chọn một chính sách bên trái để xem chi tiết.
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: NLS (TC & NC) */}
        {activeTab === 'nls' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(['ALL', 'TC', 'NC'] as const).map((tier) => (
                  <button
                    key={tier}
                    onClick={() => setNlsTier(tier)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                      nlsTier === tier ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {tier === 'ALL' ? 'Tất cả (TC & NC)' : tier === 'TC' ? 'Mức TC (THCS)' : 'Mức NC (THPT)'}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={nlsDomain}
                  onChange={(e) => setNlsDomain(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                >
                  <option value="">Tất cả Miền năng lực</option>
                  {nlsDomains.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={indQuery}
                  onChange={(e) => setIndQuery(e.target.value)}
                  placeholder="Tìm mã hoặc yêu cầu..."
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-slate-500 border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="py-2.5 px-3">Mã</th>
                    <th className="py-2.5 px-3">Mức độ</th>
                    <th className="py-2.5 px-3">Miền năng lực & Thành phần</th>
                    <th className="py-2.5 px-3">Yêu cầu cần đạt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredNls.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-bold text-brand-700 whitespace-nowrap">{item.code}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{item.level}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800">{item.domain}</div>
                        <div className="text-slate-500">{item.component}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{item.requirement}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: AN TOAN MANG (ATM1 - ATM8) */}
        {activeTab === 'atm' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-bold text-base text-slate-900">
                Khung nội dung giáo dục An toàn mạng toàn diện (CV 6206/BGDĐT-GDPT)
              </h2>
              <input
                type="text"
                value={indQuery}
                onChange={(e) => setIndQuery(e.target.value)}
                placeholder="Tìm mã ATM1–ATM8..."
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredAtm.map((item) => (
                <div key={item.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-brand-600 text-white text-xs font-bold">
                      {item.code}
                    </span>
                    <span className="text-[11px] text-slate-500">{item.level}</span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">{item.domain}</h3>
                  <p className="text-xs text-slate-700 leading-relaxed">{item.requirement}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

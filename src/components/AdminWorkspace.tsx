'use client';

import React, { useEffect, useState } from 'react';
import WorkspaceHeader from './WorkspaceHeader';
import type { ClientUser } from './HomeClient';

interface PolicyRow {
  id: string;
  code: string;
  docNumber: string;
  title: string;
  issuer: string;
  issuedDate?: string | null;
  summary: string;
  downloadUrl: string;
}

interface IndicatorRow {
  id: string;
  code: string;
  domain: string;
  component: string;
  description: string;
  level: string;
  requirement: string;
}

export default function AdminWorkspace({ user }: { user: ClientUser }) {
  const [tab, setTab] = useState<'policies' | 'nls' | 'atm'>('policies');
  const [policies, setPolicies] = useState<PolicyRow[]>([]);
  const [nlsList, setNlsList] = useState<IndicatorRow[]>([]);
  const [atmList, setAtmList] = useState<IndicatorRow[]>([]);
  const [notice, setNotice] = useState('');

  // Policy form
  const [pCode, setPCode] = useState('');
  const [pNum, setPNum] = useState('');
  const [pTitle, setPTitle] = useState('');
  const [pIssuer, setPIssuer] = useState('Bộ Giáo dục và Đào tạo');
  const [pDate, setPDate] = useState('');
  const [pUrl, setPUrl] = useState('/policies/');
  const [pSummary, setPSummary] = useState('');

  // Indicator form
  const [iCode, setICode] = useState('');
  const [iDomain, setIDomain] = useState('');
  const [iComp, setIComp] = useState('');
  const [iLevel, setILevel] = useState('THPT');
  const [iDesc, setIDesc] = useState('');
  const [iReq, setIReq] = useState('');

  const loadAll = async () => {
    const [pRes, iRes] = await Promise.all([fetch('/api/v1/admin/policies'), fetch('/api/v1/indicators')]);
    if (pRes.ok) setPolicies((await pRes.json()).policies || []);
    if (iRes.ok) {
      const d = await iRes.json();
      setNlsList(d.nls || []);
      setAtmList(d.atm || []);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const addPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    const res = await fetch('/api/v1/admin/policies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: pCode,
        docNumber: pNum,
        title: pTitle,
        issuer: pIssuer,
        issuedDate: pDate,
        downloadUrl: pUrl,
        summary: pSummary,
      }),
    });
    if (res.ok) {
      setPCode('');
      setPNum('');
      setPTitle('');
      setPSummary('');
      setNotice('Đã thêm/cập nhật chính sách mới.');
      loadAll();
    } else {
      const err = await res.json();
      setNotice(err.message || 'Lỗi lưu chính sách.');
    }
  };

  const deletePolicy = async (id: string) => {
    await fetch(`/api/v1/admin/policies/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const addIndicator = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    const framework = tab === 'nls' ? 'nls' : 'atm';
    const res = await fetch('/api/v1/admin/indicators', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        framework,
        code: iCode,
        domain: iDomain,
        component: iComp,
        description: iDesc || iComp,
        level: iLevel,
        requirement: iReq,
      }),
    });
    if (res.ok) {
      setICode('');
      setIReq('');
      setNotice('Đã lưu mã chỉ báo.');
      loadAll();
    } else {
      const err = await res.json();
      setNotice(err.message || 'Lỗi lưu chỉ báo.');
    }
  };

  const deleteIndicator = async (framework: 'nls' | 'atm', id: string) => {
    await fetch(`/api/v1/admin/indicators?framework=${framework}&id=${id}`, { method: 'DELETE' });
    loadAll();
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <WorkspaceHeader user={user} />

      <div className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-2xl text-slate-900">Quản trị HT-EduHub</h1>
            <p className="text-xs text-slate-500">Quản lý văn bản chính sách, bảng mã chỉ báo Năng lực số (NLS) & An toàn mạng.</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setTab('policies')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold ${tab === 'policies' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}
            >
              Chính sách ({policies.length})
            </button>
            <button
              onClick={() => setTab('nls')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold ${tab === 'nls' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}
            >
              Mã chỉ báo NLS ({nlsList.length})
            </button>
            <button
              onClick={() => setTab('atm')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold ${tab === 'atm' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}
            >
              Mã An toàn mạng ({atmList.length})
            </button>
          </div>
        </div>

        {notice && (
          <div className="px-4 py-2.5 rounded-xl bg-brand-50 border border-brand-200 text-brand-800 text-xs">
            {notice}
          </div>
        )}

        {tab === 'policies' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form onSubmit={addPolicy} className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-slate-900">Thêm văn bản chính sách</h2>
              <input required value={pCode} onChange={(e) => setPCode(e.target.value)} placeholder="Mã định danh (VD: CV_3456_2025)" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input required value={pNum} onChange={(e) => setPNum(e.target.value)} placeholder="Số hiệu (VD: 3456/BGDĐT-GDPT)" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input required value={pTitle} onChange={(e) => setPTitle(e.target.value)} placeholder="Tiêu đề văn bản" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input required value={pIssuer} onChange={(e) => setPIssuer(e.target.value)} placeholder="Cơ quan ban hành" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input value={pDate} onChange={(e) => setPDate(e.target.value)} placeholder="Ngày ban hành (VD: 18/12/2020)" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input required value={pUrl} onChange={(e) => setPUrl(e.target.value)} placeholder="URL tải xuống (/policies/... hoặc https://...)" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <textarea required rows={4} value={pSummary} onChange={(e) => setPSummary(e.target.value)} placeholder="Nội dung tóm tắt chính sách..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-xs font-semibold">+ Thêm chính sách</button>
            </form>

            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-slate-900">Danh sách chính sách</h2>
              <div className="space-y-2 max-h-[520px] overflow-y-auto">
                {policies.map((p) => (
                  <div key={p.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-brand-700">{p.docNumber} ({p.code})</div>
                      <div className="text-sm font-semibold text-slate-900">{p.title}</div>
                      <div className="text-xs text-slate-500 mt-1 line-clamp-2">{p.summary}</div>
                    </div>
                    <button onClick={() => deletePolicy(p.id)} className="text-xs text-red-600 hover:underline shrink-0">Xóa</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form onSubmit={addIndicator} className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-slate-900">
                Thêm/Cập nhật mã {tab === 'nls' ? 'Năng lực số' : 'An toàn mạng'}
              </h2>
              <input required value={iCode} onChange={(e) => setICode(e.target.value)} placeholder="Mã chỉ báo (VD: 1.1.NC1a)" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input required value={iDomain} onChange={(e) => setIDomain(e.target.value)} placeholder="Miền năng lực" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input required value={iComp} onChange={(e) => setIComp(e.target.value)} placeholder="Năng lực thành phần" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input required value={iLevel} onChange={(e) => setILevel(e.target.value)} placeholder="Mức độ (VD: L10-L11-L12 (NC1))" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input value={iDesc} onChange={(e) => setIDesc(e.target.value)} placeholder="Mô tả nội dung" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <textarea required rows={3} value={iReq} onChange={(e) => setIReq(e.target.value)} placeholder="Yêu cầu cần đạt..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-xs font-semibold">+ Lưu chỉ báo</button>
            </form>

            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
              <h2 className="font-display font-bold text-base text-slate-900">
                Danh sách ({tab === 'nls' ? nlsList.length : atmList.length} mã)
              </h2>
              <div className="space-y-2 max-h-[520px] overflow-y-auto">
                {(tab === 'nls' ? nlsList : atmList).map((item) => (
                  <div key={item.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                    <div className="text-xs space-y-0.5">
                      <div className="font-bold text-brand-700">{item.code} · <span className="text-slate-600 font-normal">{item.level}</span></div>
                      <div className="font-semibold text-slate-800">{item.domain} → {item.component}</div>
                      <div className="text-slate-600">{item.requirement}</div>
                    </div>
                    <button onClick={() => deleteIndicator(tab, item.id)} className="text-xs text-red-600 hover:underline shrink-0">Xóa</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useState } from 'react';

const LEVEL_OPTIONS = ['Mầm non', 'Tiểu học', 'THCS', 'THPT'];
const BADGE_COLORS = [
  { value: 'blue', label: 'Xanh dương' },
  { value: 'emerald', label: 'Xanh lá' },
  { value: 'amber', label: 'Vàng cam' },
  { value: 'purple', label: 'Tím' },
  { value: 'rose', label: 'Hồng đỏ' },
];

export default function AdminDigitalMaterialsManager({
  onNotify,
}: {
  onNotify: (msg: string, type?: 'info' | 'error') => void;
}) {
  const [subTab, setSubTab] = useState<'tools' | 'types'>('tools');
  const [tools, setTools] = useState<any[]>([]);
  const [materialTypes, setMaterialTypes] = useState<any[]>([]);

  // Tool Form
  const [editToolId, setEditToolId] = useState<string | null>(null);
  const [tName, setTName] = useState('');
  const [tCategory, setTCategory] = useState('Thiết kế học liệu');
  const [tDesc, setTDesc] = useState('');
  const [tUrl, setTUrl] = useState('https://');
  const [tLogo, setTLogo] = useState('');
  const [tBadge, setTBadge] = useState('blue');
  const [tLevels, setTLevels] = useState<string[]>(LEVEL_OPTIONS);
  const [tMatIds, setTMatIds] = useState<string[]>([]);
  const [tOrder, setTOrder] = useState(0);
  const [tActive, setTActive] = useState(true);

  // MaterialType Form
  const [editTypeId, setEditTypeId] = useState<string | null>(null);
  const [mCode, setMCode] = useState('');
  const [mName, setMName] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mIcon, setMIcon] = useState('sparkles');
  const [mLevels, setMLevels] = useState<string[]>(LEVEL_OPTIONS);
  const [mGuidance, setMGuidance] = useState('');
  const [mOrder, setMOrder] = useState(0);
  const [mActive, setMActive] = useState(true);

  const loadAll = async () => {
    const [tRes, mRes] = await Promise.all([
      fetch('/api/v1/admin/content-tools'),
      fetch('/api/v1/admin/material-types'),
    ]);
    if (tRes.ok) setTools((await tRes.json()).tools || []);
    if (mRes.ok) setMaterialTypes((await mRes.json()).materialTypes || []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleArr = (arr: string[], val: string, setter: (v: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const resetToolForm = () => {
    setEditToolId(null);
    setTName('');
    setTCategory('Thiết kế học liệu');
    setTDesc('');
    setTUrl('https://');
    setTLogo('');
    setTBadge('blue');
    setTLevels(LEVEL_OPTIONS);
    setTMatIds([]);
    setTOrder(tools.length + 1);
    setTActive(true);
  };

  const startEditTool = (t: any) => {
    setEditToolId(t.id);
    setTName(t.name);
    setTCategory(t.category);
    setTDesc(t.description);
    setTUrl(t.url);
    setTLogo(t.logoUrl || '');
    setTBadge(t.badgeColor || 'blue');
    setTLevels(Array.isArray(t.educationLevels) ? t.educationLevels : []);
    setTMatIds(Array.isArray(t.materialTypeIds) ? t.materialTypeIds : []);
    setTOrder(t.sortOrder ?? 0);
    setTActive(!!t.isActive);
  };

  const submitTool = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editToolId ? `/api/v1/admin/content-tools/${editToolId}` : '/api/v1/admin/content-tools';
    const method = editToolId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: tName,
        category: tCategory,
        description: tDesc,
        url: tUrl,
        logoUrl: tLogo || null,
        badgeColor: tBadge,
        educationLevels: tLevels,
        materialTypeIds: tMatIds,
        sortOrder: Number(tOrder),
        isActive: tActive,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.message || 'Lỗi lưu công cụ.', 'error');
    } else {
      onNotify(editToolId ? 'Đã cập nhật công cụ.' : 'Đã thêm công cụ mới.');
      resetToolForm();
      loadAll();
    }
  };

  const toggleToolActive = async (t: any) => {
    await fetch(`/api/v1/admin/content-tools/${t.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !t.isActive }),
    });
    loadAll();
  };

  const moveToolOrder = async (t: any, delta: number) => {
    await fetch(`/api/v1/admin/content-tools/${t.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sortOrder: t.sortOrder + delta }),
    });
    loadAll();
  };

  const deleteTool = async (t: any) => {
    if (!confirm(`Xác nhận xóa công cụ "${t.name}"?`)) return;
    await fetch(`/api/v1/admin/content-tools/${t.id}`, { method: 'DELETE' });
    if (editToolId === t.id) resetToolForm();
    onNotify('Đã xóa công cụ.');
    loadAll();
  };

  // Material Type Handlers
  const resetTypeForm = () => {
    setEditTypeId(null);
    setMCode('');
    setMName('');
    setMDesc('');
    setMIcon('sparkles');
    setMLevels(LEVEL_OPTIONS);
    setMGuidance('');
    setMOrder(materialTypes.length + 1);
    setMActive(true);
  };

  const startEditType = (m: any) => {
    setEditTypeId(m.id);
    setMCode(m.code);
    setMName(m.name);
    setMDesc(m.description);
    setMIcon(m.icon || 'sparkles');
    setMLevels(Array.isArray(m.educationLevels) ? m.educationLevels : []);
    setMGuidance(m.aiGuidance || '');
    setMOrder(m.sortOrder ?? 0);
    setMActive(!!m.isActive);
  };

  const submitType = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editTypeId ? `/api/v1/admin/material-types/${editTypeId}` : '/api/v1/admin/material-types';
    const method = editTypeId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: mCode,
        name: mName,
        description: mDesc,
        icon: mIcon,
        educationLevels: mLevels,
        aiGuidance: mGuidance || null,
        sortOrder: Number(mOrder),
        isActive: mActive,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.message || 'Lỗi lưu loại học liệu.', 'error');
    } else {
      onNotify(editTypeId ? 'Đã cập nhật loại học liệu.' : 'Đã thêm loại học liệu mới.');
      resetTypeForm();
      loadAll();
    }
  };

  const toggleTypeActive = async (m: any) => {
    await fetch(`/api/v1/admin/material-types/${m.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !m.isActive }),
    });
    loadAll();
  };

  const moveTypeOrder = async (m: any, delta: number) => {
    await fetch(`/api/v1/admin/material-types/${m.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sortOrder: m.sortOrder + delta }),
    });
    loadAll();
  };

  const deleteType = async (m: any) => {
    if (!confirm(`Xác nhận xóa loại học liệu "${m.name}"?`)) return;
    await fetch(`/api/v1/admin/material-types/${m.id}`, { method: 'DELETE' });
    if (editTypeId === m.id) resetTypeForm();
    onNotify('Đã xóa loại học liệu.');
    loadAll();
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button
          onClick={() => setSubTab('tools')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${subTab === 'tools' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200'}`}
        >
          Công cụ ({tools.length})
        </button>
        <button
          onClick={() => setSubTab('types')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${subTab === 'types' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200'}`}
        >
          Loại học liệu ({materialTypes.length})
        </button>
      </div>

      {subTab === 'tools' ? (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <form onSubmit={submitTool} className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900">
                {editToolId ? 'Sửa công cụ' : 'Thêm công cụ mới'}
              </h2>
              {editToolId && (
                <button type="button" onClick={resetToolForm} className="text-xs text-slate-500 hover:underline">Hủy sửa</button>
              )}
            </div>
            <input required value={tName} onChange={(e) => setTName(e.target.value)} placeholder="Tên công cụ (VD: Canva)" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input required value={tCategory} onChange={(e) => setTCategory(e.target.value)} placeholder="Nhãn nhóm" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <select value={tBadge} onChange={(e) => setTBadge(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-xs">
                {BADGE_COLORS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <input required value={tUrl} onChange={(e) => setTUrl(e.target.value)} placeholder="URL (https://...)" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <input value={tLogo} onChange={(e) => setTLogo(e.target.value)} placeholder="URL Logo (tùy chọn)" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <textarea required rows={2} value={tDesc} onChange={(e) => setTDesc(e.target.value)} placeholder="Mô tả công cụ..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-1">Cấp học áp dụng:</div>
              <div className="flex flex-wrap gap-1.5">
                {LEVEL_OPTIONS.map((lv) => (
                  <label key={lv} className="inline-flex items-center gap-1 text-xs bg-slate-50 px-2 py-1 rounded border border-slate-200 cursor-pointer">
                    <input type="checkbox" checked={tLevels.includes(lv)} onChange={() => toggleArr(tLevels, lv, setTLevels)} />
                    <span>{lv}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-1">Loại học liệu liên quan:</div>
              <div className="max-h-28 overflow-y-auto space-y-1 p-2 rounded-xl bg-slate-50 border border-slate-200">
                {materialTypes.map((mt) => (
                  <label key={mt.id} className="flex items-center gap-1.5 text-xs cursor-pointer">
                    <input type="checkbox" checked={tMatIds.includes(mt.id)} onChange={() => toggleArr(tMatIds, mt.id, setTMatIds)} />
                    <span>{mt.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <input type="number" value={tOrder} onChange={(e) => setTOrder(Number(e.target.value))} placeholder="Thứ tự" className="w-24 px-3 py-1.5 rounded-xl border border-slate-200 text-xs" />
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input type="checkbox" checked={tActive} onChange={(e) => setTActive(e.target.checked)} />
                <span>Hiển thị</span>
              </label>
            </div>

            <button type="submit" className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">
              {editToolId ? 'Cập nhật công cụ' : '+ Thêm công cụ'}
            </button>
          </form>

          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
            <h2 className="font-display font-bold text-base text-slate-900">Danh sách công cụ ({tools.length})</h2>
            <div className="space-y-2 max-h-[620px] overflow-y-auto">
              {tools.map((t) => (
                <div key={t.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3 text-xs">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-slate-500">#{t.sortOrder}</span>
                      <span className="font-bold text-slate-900 text-sm">{t.name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 font-semibold">{t.category}</span>
                      <span className={`px-2 py-0.5 rounded-full font-semibold ${t.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                        {t.isActive ? 'Bật' : 'Tắt'}
                      </span>
                    </div>
                    <div className="text-slate-600">{t.description}</div>
                    <div className="text-[11px] text-slate-400 truncate">{t.url}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 shrink-0">
                    <button onClick={() => moveToolOrder(t, -1)} className="px-2 py-1 rounded bg-white border border-slate-200">↑</button>
                    <button onClick={() => moveToolOrder(t, 1)} className="px-2 py-1 rounded bg-white border border-slate-200">↓</button>
                    <button onClick={() => toggleToolActive(t)} className="px-2 py-1 rounded bg-white border border-slate-200">{t.isActive ? 'Tắt' : 'Bật'}</button>
                    <button onClick={() => startEditTool(t)} className="px-2 py-1 rounded bg-white border border-slate-200 text-brand-700 font-semibold">Sửa</button>
                    <button onClick={() => deleteTool(t)} className="px-2 py-1 rounded bg-white border border-red-200 text-red-600 font-semibold">Xóa</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <form onSubmit={submitType} className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900">
                {editTypeId ? 'Sửa loại học liệu' : 'Thêm loại học liệu'}
              </h2>
              {editTypeId && (
                <button type="button" onClick={resetTypeForm} className="text-xs text-slate-500 hover:underline">Hủy sửa</button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input required value={mCode} onChange={(e) => setMCode(e.target.value)} placeholder="Mã (VD: slide)" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input value={mIcon} onChange={(e) => setMIcon(e.target.value)} placeholder="Icon (slide/video...)" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            </div>
            <input required value={mName} onChange={(e) => setMName(e.target.value)} placeholder="Tên loại học liệu..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <textarea required rows={2} value={mDesc} onChange={(e) => setMDesc(e.target.value)} placeholder="Mô tả ngắn..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <textarea rows={3} value={mGuidance} onChange={(e) => setMGuidance(e.target.value)} placeholder="Hướng dẫn riêng cho AI (bổ sung vào prompt)..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
            <div>
              <div className="text-xs font-semibold text-slate-700 mb-1">Cấp học áp dụng:</div>
              <div className="flex flex-wrap gap-1.5">
                {LEVEL_OPTIONS.map((lv) => (
                  <label key={lv} className="inline-flex items-center gap-1 text-xs bg-slate-50 px-2 py-1 rounded border border-slate-200 cursor-pointer">
                    <input type="checkbox" checked={mLevels.includes(lv)} onChange={() => toggleArr(mLevels, lv, setMLevels)} />
                    <span>{lv}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <input type="number" value={mOrder} onChange={(e) => setMOrder(Number(e.target.value))} placeholder="Thứ tự" className="w-24 px-3 py-1.5 rounded-xl border border-slate-200 text-xs" />
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input type="checkbox" checked={mActive} onChange={(e) => setMActive(e.target.checked)} />
                <span>Hiển thị</span>
              </label>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">
              {editTypeId ? 'Cập nhật loại học liệu' : '+ Thêm loại học liệu'}
            </button>
          </form>

          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
            <h2 className="font-display font-bold text-base text-slate-900">Danh sách loại học liệu ({materialTypes.length})</h2>
            <div className="space-y-2 max-h-[620px] overflow-y-auto">
              {materialTypes.map((m) => (
                <div key={m.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3 text-xs">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-slate-500">#{m.sortOrder}</span>
                      <span className="font-bold text-slate-900 text-sm">{m.name}</span>
                      <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[11px]">{m.code}</span>
                      <span className={`px-2 py-0.5 rounded-full font-semibold ${m.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                        {m.isActive ? 'Bật' : 'Tắt'}
                      </span>
                    </div>
                    <div className="text-slate-600">{m.description}</div>
                    {m.aiGuidance && <div className="text-[11px] text-brand-700">AI: {m.aiGuidance}</div>}
                  </div>
                  <div className="flex flex-wrap items-center gap-1 shrink-0">
                    <button onClick={() => moveTypeOrder(m, -1)} className="px-2 py-1 rounded bg-white border border-slate-200">↑</button>
                    <button onClick={() => moveTypeOrder(m, 1)} className="px-2 py-1 rounded bg-white border border-slate-200">↓</button>
                    <button onClick={() => toggleTypeActive(m)} className="px-2 py-1 rounded bg-white border border-slate-200">{m.isActive ? 'Tắt' : 'Bật'}</button>
                    <button onClick={() => startEditType(m)} className="px-2 py-1 rounded bg-white border border-slate-200 text-brand-700 font-semibold">Sửa</button>
                    <button onClick={() => deleteType(m)} className="px-2 py-1 rounded bg-white border border-red-200 text-red-600 font-semibold">Xóa</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

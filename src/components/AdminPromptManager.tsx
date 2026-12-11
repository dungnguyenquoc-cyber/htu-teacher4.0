'use client';

import React, { useEffect, useState } from 'react';

export interface PromptSampleRow {
  id: string;
  title: string;
  category: string;
  shortDesc?: string | null;
  promptContent: string;
  exampleOutput?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export default function AdminPromptManager({
  onNotify,
}: {
  onNotify: (msg: string, type?: 'info' | 'error') => void;
}) {
  const [prompts, setPrompts] = useState<PromptSampleRow[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Soạn giáo án 5512');
  const [shortDesc, setShortDesc] = useState('');
  const [promptContent, setPromptContent] = useState('');
  const [exampleOutput, setExampleOutput] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadPrompts = async () => {
    const res = await fetch('/api/v1/admin/prompt-samples');
    if (res.ok) {
      const d = await res.json();
      setPrompts(d.prompts || []);
    }
  };

  useEffect(() => {
    loadPrompts();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Soạn giáo án 5512');
    setShortDesc('');
    setPromptContent('');
    setExampleOutput('');
    setSortOrder(prompts.length + 1);
    setIsActive(true);
  };

  const startEdit = (p: PromptSampleRow) => {
    setEditingId(p.id);
    setTitle(p.title);
    setCategory(p.category);
    setShortDesc(p.shortDesc || '');
    setPromptContent(p.promptContent);
    setExampleOutput(p.exampleOutput || '');
    setSortOrder(p.sortOrder);
    setIsActive(p.isActive);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId ? `/api/v1/admin/prompt-samples/${editingId}` : '/api/v1/admin/prompt-samples';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          category,
          shortDesc: shortDesc || null,
          promptContent,
          exampleOutput: exampleOutput || null,
          sortOrder: Number(sortOrder),
          isActive,
        }),
      });
      if (res.ok) {
        onNotify(editingId ? 'Đã cập nhật prompt mẫu.' : 'Đã thêm prompt mẫu mới.');
        resetForm();
        loadPrompts();
      } else {
        const err = await res.json();
        onNotify(err.message || 'Lỗi lưu prompt.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (p: PromptSampleRow) => {
    await fetch(`/api/v1/admin/prompt-samples/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !p.isActive }),
    });
    loadPrompts();
  };

  const moveOrder = async (p: PromptSampleRow, delta: number) => {
    await fetch(`/api/v1/admin/prompt-samples/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sortOrder: p.sortOrder + delta }),
    });
    loadPrompts();
  };

  const handleDelete = async (p: PromptSampleRow) => {
    if (!confirm(`Xóa prompt mẫu "${p.title}"?`)) return;
    await fetch(`/api/v1/admin/prompt-samples/${p.id}`, { method: 'DELETE' });
    if (editingId === p.id) resetForm();
    loadPrompts();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      <form onSubmit={handleSubmit} className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-slate-900">
            {editingId ? 'Sửa Prompt mẫu' : 'Thêm Prompt mẫu'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-slate-500 hover:underline">Hủy sửa</button>
          )}
        </div>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tiêu đề prompt..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
        <div className="grid grid-cols-2 gap-2">
          <input required value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Danh mục" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} placeholder="Thứ tự" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
        </div>
        <input value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} placeholder="Mô tả ngắn..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
        <textarea required rows={4} value={promptContent} onChange={(e) => setPromptContent(e.target.value)} placeholder="Nội dung câu lệnh prompt..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
        <textarea rows={2} value={exampleOutput} onChange={(e) => setExampleOutput(e.target.value)} placeholder="Ví dụ kết quả (tùy chọn)..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          <span>Hiển thị trên trang Kỹ thuật Prompt</span>
        </label>
        <button type="submit" disabled={saving} className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">
          {saving ? 'Đang lưu...' : editingId ? 'Cập nhật Prompt' : '+ Thêm Prompt mẫu'}
        </button>
      </form>

      <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
        <h2 className="font-display font-bold text-base text-slate-900">Danh sách Prompt mẫu ({prompts.length})</h2>
        <div className="space-y-2 max-h-[540px] overflow-y-auto">
          {prompts.map((p) => (
            <div key={p.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono text-slate-500">#{p.sortOrder}</span>
                  <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 font-semibold">{p.category}</span>
                  <span className={`px-2 py-0.5 rounded-full font-semibold ${p.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    {p.isActive ? 'Đang bật' : 'Đang ẩn'}
                  </span>
                </div>
                <div className="text-sm font-semibold text-slate-900">{p.title}</div>
                {p.shortDesc && <div className="text-xs text-slate-500">{p.shortDesc}</div>}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button onClick={() => moveOrder(p, -1)} className="px-2 py-1 rounded bg-white border border-slate-200 text-xs" title="Lên">↑</button>
                <button onClick={() => moveOrder(p, 1)} className="px-2 py-1 rounded bg-white border border-slate-200 text-xs" title="Xuống">↓</button>
                <button onClick={() => toggleActive(p)} className="px-2 py-1 rounded bg-white border border-slate-200 text-xs">{p.isActive ? 'Ẩn' : 'Bật'}</button>
                <button onClick={() => startEdit(p)} className="px-2 py-1 rounded bg-white border border-slate-200 text-brand-700 text-xs font-semibold">Sửa</button>
                <button onClick={() => handleDelete(p)} className="px-2 py-1 rounded bg-white border border-red-200 text-red-600 text-xs font-semibold">Xóa</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

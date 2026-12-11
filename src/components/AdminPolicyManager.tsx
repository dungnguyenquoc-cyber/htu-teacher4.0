'use client';

import React, { useState } from 'react';

export interface PolicySummaryJson {
  keyPoints: string[];
  checklist: { id: string; text: string }[];
  faqs: { question: string; answer: string }[];
}

export interface AdminPolicyRow {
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

const WORK_GROUP_OPTIONS = ['Soạn giáo án', 'Chủ nhiệm', 'Chuyển đổi số'];
const BADGE_COLORS = [
  { value: 'blue', label: 'Xanh dương' },
  { value: 'emerald', label: 'Xanh lá' },
  { value: 'amber', label: 'Vàng cam' },
  { value: 'purple', label: 'Tím' },
  { value: 'rose', label: 'Hồng đỏ' },
];

export default function AdminPolicyManager({
  policies,
  onReload,
  onNotify,
}: {
  policies: AdminPolicyRow[];
  onReload: () => void;
  onNotify: (msg: string, type?: 'info' | 'error') => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [docNumber, setDocNumber] = useState('');
  const [title, setTitle] = useState('');
  const [issuer, setIssuer] = useState('Bộ Giáo dục và Đào tạo');
  const [issuedDate, setIssuedDate] = useState('');
  const [workGroups, setWorkGroups] = useState<string[]>(['Soạn giáo án']);
  const [badgeColor, setBadgeColor] = useState('blue');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [summaryJsonText, setSummaryJsonText] = useState(
    JSON.stringify(
      {
        keyPoints: ['**Điểm cốt lõi 1:** Nội dung tóm tắt ngắn gọn...'],
        checklist: [{ id: 'c1', text: 'Đầu việc cụ thể giáo viên cần thực hiện' }],
        faqs: [{ question: 'Câu hỏi thường gặp?', answer: 'Câu trả lời ngắn gọn.' }],
      },
      null,
      2
    )
  );
  const [aiExtracting, setAiExtracting] = useState(false);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setCode('');
    setDocNumber('');
    setTitle('');
    setIssuer('Bộ Giáo dục và Đào tạo');
    setIssuedDate('');
    setWorkGroups(['Soạn giáo án']);
    setBadgeColor('blue');
    setPdfFile(null);
    setSummaryJsonText(
      JSON.stringify(
        {
          keyPoints: ['**Điểm cốt lõi 1:** Nội dung tóm tắt ngắn gọn...'],
          checklist: [{ id: 'c1', text: 'Đầu việc cụ thể giáo viên cần thực hiện' }],
          faqs: [{ question: 'Câu hỏi thường gặp?', answer: 'Câu trả lời ngắn gọn.' }],
        },
        null,
        2
      )
    );
  };

  const startEdit = (p: AdminPolicyRow) => {
    setEditingId(p.id);
    setCode(p.code);
    setDocNumber(p.docNumber);
    setTitle(p.title);
    setIssuer(p.issuer);
    setIssuedDate(p.issuedDate || '');
    setWorkGroups(Array.isArray(p.workGroups) ? p.workGroups : []);
    setBadgeColor(p.badgeColor || 'blue');
    setPdfFile(null);
    setSummaryJsonText(
      JSON.stringify(
        p.summaryJson || {
          keyPoints: [p.summary],
          checklist: [],
          faqs: [],
        },
        null,
        2
      )
    );
  };

  const toggleWorkGroup = (wg: string) => {
    setWorkGroups((prev) => (prev.includes(wg) ? prev.filter((x) => x !== wg) : [...prev, wg]));
  };

  const handleExtractAi = async () => {
    if (!pdfFile && !editingId) {
      onNotify('Vui lòng chọn tệp PDF trước khi trích xuất bằng AI.', 'error');
      return;
    }
    setAiExtracting(true);
    try {
      const fd = new FormData();
      if (pdfFile) fd.append('file', pdfFile);
      if (editingId) fd.append('policyId', editingId);

      const res = await fetch('/api/v1/admin/policies/extract-ai', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.message || 'Không thể trích xuất JSON bằng AI.', 'error');
      } else {
        setSummaryJsonText(JSON.stringify(data.summaryJson, null, 2));
        onNotify(`AI đã trích xuất ${data.extractedChars} ký tự từ PDF và tạo sẵn điểm cốt lõi, checklist, FAQ. Hãy kiểm tra và chỉnh sửa trước khi lưu.`);
      }
    } catch {
      onNotify('Lỗi kết nối khi gọi AI trích xuất PDF.', 'error');
    } finally {
      setAiExtracting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let parsedJson: PolicySummaryJson;
    try {
      parsedJson = JSON.parse(summaryJsonText);
    } catch {
      onNotify('Cấu trúc JSON (điểm cốt lõi / checklist / FAQ) không hợp lệ. Vui lòng kiểm tra dấu ngoặc.', 'error');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('code', code);
      fd.append('docNumber', docNumber);
      fd.append('title', title);
      fd.append('issuer', issuer);
      fd.append('issuedDate', issuedDate);
      fd.append('workGroups', JSON.stringify(workGroups));
      fd.append('badgeColor', badgeColor);
      fd.append('summary', (parsedJson.keyPoints || []).join('\n'));
      fd.append('summaryJson', JSON.stringify(parsedJson));
      if (pdfFile) fd.append('file', pdfFile);

      const url = editingId ? `/api/v1/admin/policies/${editingId}` : '/api/v1/admin/policies';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await fetch(url, { method, body: fd });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.message || 'Lỗi lưu văn bản chính sách.', 'error');
      } else {
        onNotify(editingId ? 'Đã cập nhật văn bản chính sách.' : 'Đã thêm văn bản chính sách mới.');
        resetForm();
        onReload();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: AdminPolicyRow) => {
    if (!confirm(`Xác nhận xóa văn bản "${p.docNumber} - ${p.title}"?`)) return;
    const res = await fetch(`/api/v1/admin/policies/${p.id}`, { method: 'DELETE' });
    if (res.ok) {
      if (editingId === p.id) resetForm();
      onNotify('Đã xóa văn bản chính sách.');
      onReload();
    } else {
      onNotify('Không thể xóa văn bản.', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      {/* Form */}
      <form onSubmit={handleSubmit} className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-slate-900">
            {editingId ? 'Sửa văn bản chính sách' : 'Thêm văn bản chính sách'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-slate-500 hover:underline">
              Hủy sửa
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="Mã (VD: CV_5512)" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input required value={docNumber} onChange={(e) => setDocNumber(e.target.value)} placeholder="Số hiệu (5512/BGDĐT)" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
        </div>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tên văn bản..." className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
        <div className="grid grid-cols-2 gap-2">
          <input required value={issuer} onChange={(e) => setIssuer(e.target.value)} placeholder="Cơ quan ban hành" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          <input value={issuedDate} onChange={(e) => setIssuedDate(e.target.value)} placeholder="Ngày ban hành" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">Nhóm việc liên quan:</label>
          <div className="flex flex-wrap gap-2">
            {WORK_GROUP_OPTIONS.map((wg) => (
              <label key={wg} className="inline-flex items-center gap-1.5 text-xs bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 cursor-pointer">
                <input type="checkbox" checked={workGroups.includes(wg)} onChange={() => toggleWorkGroup(wg)} />
                <span>{wg}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 items-center">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Màu nhãn badge:</label>
            <select value={badgeColor} onChange={(e) => setBadgeColor(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
              {BADGE_COLORS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tải lên PDF (&le; 5MB):</label>
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              className="w-full text-[11px] text-slate-600"
            />
          </div>
        </div>

        <div className="pt-1 flex items-center justify-between gap-2">
          <label className="text-xs font-semibold text-slate-700">
            Nội dung JSON tĩnh (Điểm cốt lõi, Checklist, FAQ):
          </label>
          <button
            type="button"
            onClick={handleExtractAi}
            disabled={aiExtracting}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-[11px] font-semibold shrink-0"
          >
            {aiExtracting ? 'AI đang trích xuất...' : editingId ? 'Tạo lại bằng AI' : 'Trích xuất PDF bằng AI'}
          </button>
        </div>

        <textarea
          rows={10}
          value={summaryJsonText}
          onChange={(e) => setSummaryJsonText(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-[11px]"
        />

        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold"
        >
          {saving ? 'Đang lưu...' : editingId ? 'Cập nhật chính sách' : '+ Lưu chính sách mới'}
        </button>
      </form>

      {/* List */}
      <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-display font-bold text-base text-slate-900">Danh sách chính sách ({policies.length})</h2>
        <div className="space-y-2.5 max-h-[640px] overflow-y-auto">
          {policies.map((p) => (
            <div key={p.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-brand-700">{p.docNumber}</span>
                  {(p.workGroups || []).map((wg) => (
                    <span key={wg} className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-semibold text-slate-700">
                      {wg}
                    </span>
                  ))}
                </div>
                <div className="text-sm font-semibold text-slate-900">{p.title}</div>
                <div className="text-[11px] text-slate-500">
                  {p.issuer} {p.issuedDate ? `· ${p.issuedDate}` : ''} · {p.summaryJson?.faqs?.length || 0} FAQ
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => startEdit(p)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-brand-50 text-brand-700 text-xs font-semibold"
                >
                  Sửa
                </button>
                <button
                  onClick={() => handleDelete(p)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-red-200 hover:bg-red-50 text-red-600 text-xs font-semibold"
                >
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

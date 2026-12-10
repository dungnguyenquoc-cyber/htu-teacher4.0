'use client';

import React, { useEffect, useState } from 'react';
import WorkspaceHeader from './WorkspaceHeader';
import type { ClientUser } from './HomeClient';

interface PlanItem {
  id: string;
  title: string;
  status: string;
  aiAssisted: boolean;
  currentVersionNo: number;
  updatedAt: string;
  content: Record<string, unknown>;
  templateVersion: {
    template: {
      code: string;
      name: string;
    };
  };
}

interface PlanVersionItem {
  id: string;
  versionNo: number;
  changeSummary: string | null;
  createdAt: string;
}

export default function PlansWorkspace({ user }: { user: ClientUser }) {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [selected, setSelected] = useState<PlanItem | null>(null);
  const [versions, setVersions] = useState<PlanVersionItem[]>([]);

  const [newTitle, setNewTitle] = useState('');
  const [newTemplate, setNewTemplate] = useState<'PL3_GV' | 'PL4_KHBD'>('PL4_KHBD');
  const [creating, setCreating] = useState(false);

  const [editTitle, setEditTitle] = useState('');
  const [editStatus, setEditStatus] = useState<'draft' | 'published'>('draft');
  const [editSubject, setEditSubject] = useState('');
  const [editGrade, setEditGrade] = useState('');
  const [editSummaryText, setEditSummaryText] = useState('');
  const [saving, setSaving] = useState(false);

  const [aiTopic, setAiTopic] = useState('');
  const [aiRunning, setAiRunning] = useState(false);
  const [notice, setNotice] = useState('');

  const loadPlans = async () => {
    const res = await fetch('/api/v1/plans');
    if (res.ok) {
      const data = await res.json();
      setPlans(data.plans || []);
    }
  };

  const loadPlanDetail = async (id: string) => {
    const res = await fetch(`/api/v1/plans/${id}`);
    if (res.ok) {
      const data = await res.json();
      const p: PlanItem = data.plan;
      setSelected(p);
      setVersions(data.plan.versions || []);
      setEditTitle(p.title);
      setEditStatus(p.status === 'published' ? 'published' : 'draft');
      setEditSubject(String(p.content?.subject || ''));
      setEditGrade(String(p.content?.grade || ''));
      setEditSummaryText(JSON.stringify(p.content || {}, null, 2));
    }
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || creating) return;
    setCreating(true);
    setNotice('');

    const defaultContent =
      newTemplate === 'PL3_GV'
        ? {
            schoolName: 'Trường THCS/THPT ...',
            department: 'Tổ chuyên môn ...',
            teacherName: user.fullName,
            subject: 'Tin học',
            grade: 'Khối 8',
            schoolYear: '2026-2027',
            items: [{ lessonTitle: 'Bài 1: Mở đầu', periods: 2, week: 'Tuần 1', equipment: 'Máy chiếu' }],
          }
        : {
            lessonTitle: newTitle.trim(),
            subject: 'Tin học',
            grade: '8',
            durationPeriods: 2,
            materials: 'SGK, máy chiếu, phiếu học tập',
            objectives: {
              knowledge: 'Nêu được khái niệm cơ bản của bài học.',
              competencies: 'Vận dụng giải quyết vấn đề thực tiễn.',
              qualities: 'Chăm chỉ, trách nhiệm.',
            },
            activities: [
              { name: 'Hoạt động 1: Khởi động', goal: 'Tạo hứng thú', process: 'Đặt câu hỏi gợi mở', product: 'Câu trả lời của HS' },
              { name: 'Hoạt động 2: Hình thành kiến thức', goal: 'Tiếp thu kiến thức mới', process: 'Thảo luận nhóm', product: 'Phiếu học tập' },
            ],
          };

    const res = await fetch('/api/v1/plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        templateCode: newTemplate,
        title: newTitle.trim(),
        content: defaultContent,
      }),
    });

    setCreating(false);
    if (res.ok) {
      const data = await res.json();
      setNewTitle('');
      await loadPlans();
      await loadPlanDetail(data.plan.id);
      setNotice('Đã tạo kế hoạch mới (v1).');
    } else {
      const err = await res.json();
      setNotice(err.message || 'Lỗi tạo kế hoạch.');
    }
  };

  const handleSave = async () => {
    if (!selected || saving) return;
    setSaving(true);
    setNotice('');
    try {
      let parsedContent = JSON.parse(editSummaryText);
      parsedContent = {
        ...parsedContent,
        subject: editSubject || parsedContent.subject,
        grade: editGrade || parsedContent.grade,
      };

      const res = await fetch(`/api/v1/plans/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle,
          status: editStatus,
          content: parsedContent,
        }),
      });

      if (res.ok) {
        await loadPlans();
        await loadPlanDetail(selected.id);
        setNotice('Đã lưu phiên bản mới thành công.');
      } else {
        const err = await res.json();
        setNotice(err.message || 'Lỗi khi lưu.');
      }
    } catch {
      setNotice('Nội dung JSON chưa hợp lệ, vui lòng kiểm tra lại.');
    } finally {
      setSaving(false);
    }
  };

  const handleAiGenerate = async () => {
    if (!selected || aiRunning) return;
    setAiRunning(true);
    setNotice('');
    const res = await fetch(`/api/v1/plans/${selected.id}/ai/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: aiTopic || editTitle,
        subject: editSubject || 'Tin học',
        grade: editGrade || '8',
      }),
    });
    setAiRunning(false);
    if (res.ok) {
      await loadPlanDetail(selected.id);
      setNotice('Đã sinh bản nháp AI (trạng thái Draft, chờ giáo viên rà soát).');
    } else {
      const err = await res.json();
      setNotice(err.message || 'Không thể sinh gợi ý AI.');
    }
  };

  const handleExportDocx = async () => {
    if (!selected) return;
    const res = await fetch(`/api/v1/plans/${selected.id}/export`, { method: 'POST' });
    if (!res.ok) {
      setNotice('Không thể xuất file DOCX.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selected.templateVersion.template.code}-${selected.title}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <WorkspaceHeader user={user} />

      <div className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Create + List */}
        <div className="lg:col-span-1 space-y-4">
          <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h2 className="font-display font-bold text-base text-slate-900">Tạo kế hoạch mới (CV 5512)</h2>
            <select
              value={newTemplate}
              onChange={(e) => setNewTemplate(e.target.value as 'PL3_GV' | 'PL4_KHBD')}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            >
              <option value="PL4_KHBD">PL IV — Kế hoạch bài dạy (Giáo án)</option>
              <option value="PL3_GV">PL III — Kế hoạch giáo dục cá nhân</option>
            </select>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Tên bài dạy hoặc kế hoạch..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm"
            >
              {creating ? 'Đang tạo...' : '+ Tạo bản nháp'}
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
            <h3 className="font-display font-bold text-sm text-slate-700">Danh sách kế hoạch ({plans.length})</h3>
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {plans.map((p) => (
                <div
                  key={p.id}
                  onClick={() => loadPlanDetail(p.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-colors ${
                    selected?.id === p.id
                      ? 'bg-brand-50 border-brand-300'
                      : 'bg-slate-50 border-slate-200 hover:border-brand-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-brand-700">{p.templateVersion.template.code}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                      v{p.currentVersionNo} · {p.status}
                    </span>
                  </div>
                  <p className="font-semibold text-sm text-slate-900 mt-1 truncate">{p.title}</p>
                </div>
              ))}
              {plans.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-4">Chưa có kế hoạch nào.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right: Editor & Export */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6">
          {selected ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-xs font-semibold text-brand-700">{selected.templateVersion.template.name}</span>
                  <h2 className="font-display font-bold text-xl text-slate-900">{selected.title}</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleExportDocx}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Xuất Word (.docx)
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                  >
                    {saving ? 'Đang lưu...' : 'Lưu phiên bản mới'}
                  </button>
                </div>
              </div>

              {notice && (
                <div className="px-4 py-2.5 rounded-xl bg-brand-50 border border-brand-200 text-brand-800 text-xs">
                  {notice}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tiêu đề</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Môn học</label>
                  <input
                    type="text"
                    value={editSubject}
                    onChange={(e) => setEditSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Trạng thái</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as 'draft' | 'published')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  >
                    <option value="draft">Bản nháp (Draft)</option>
                    <option value="published">Hoàn thiện (Published)</option>
                  </select>
                </div>
              </div>

              {/* AI Draft Box */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Nhập chủ đề để AI gợi ý nội dung..."
                  className="flex-grow px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm"
                />
                <button
                  type="button"
                  onClick={handleAiGenerate}
                  disabled={aiRunning}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shrink-0"
                >
                  {aiRunning ? 'AI đang soạn...' : 'AI Gợi ý bản nháp'}
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nội dung cấu trúc (JSON Schema của {selected.templateVersion.template.code})
                </label>
                <textarea
                  rows={12}
                  value={editSummaryText}
                  onChange={(e) => setEditSummaryText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs"
                />
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-700 mb-2">Lịch sử phiên bản</h4>
                <div className="flex flex-wrap gap-2">
                  {versions.map((v) => (
                    <span key={v.id} className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs text-slate-700">
                      v{v.versionNo}: {v.changeSummary || 'Đã lưu'}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-slate-400 py-20">
              Chọn một kế hoạch bên trái hoặc tạo kế hoạch mới để bắt đầu soạn thảo.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

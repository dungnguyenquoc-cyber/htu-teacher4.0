'use client';

import React, { useEffect, useMemo, useState } from 'react';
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

interface IndicatorItem {
  id: string;
  code: string;
  domain: string;
  component: string;
  description: string;
  level: string;
  requirement: string;
}

interface SelectedIndicator {
  framework: 'NLS' | 'ATM';
  code: string;
  domain: string;
  component: string;
  requirement: string;
}

export default function PlansWorkspace({ user }: { user: ClientUser }) {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [selected, setSelected] = useState<PlanItem | null>(null);
  const [versions, setVersions] = useState<PlanVersionItem[]>([]);

  const [nlsList, setNlsList] = useState<IndicatorItem[]>([]);
  const [atmList, setAtmList] = useState<IndicatorItem[]>([]);

  // Indicator selector state
  const [framework, setFramework] = useState<'NLS' | 'ATM'>('NLS');
  const [selectedDomain, setSelectedDomain] = useState('');
  const [selectedComponent, setSelectedComponent] = useState('');
  const [chosenIndicators, setChosenIndicators] = useState<SelectedIndicator[]>([]);

  const [newTitle, setNewTitle] = useState('');
  const [newTemplate, setNewTemplate] = useState<'PL3_GV' | 'PL4_KHBD'>('PL4_KHBD');
  const [newSubject, setNewSubject] = useState('Tin học');
  const [newGrade, setNewGrade] = useState('10');
  const [newPeriods, setNewPeriods] = useState(2);
  const [newMaterials, setNewMaterials] = useState('SGK, máy chiếu, phiếu học tập');
  const [newRequirements, setNewRequirements] = useState('');
  const [newTemplateFile, setNewTemplateFile] = useState('');
  const [newIndicators, setNewIndicators] = useState<SelectedIndicator[]>([]);
  const [showNewIndPicker, setShowNewIndPicker] = useState(false);
  const [creating, setCreating] = useState(false);

  const [editTitle, setEditTitle] = useState('');
  const [editStatus, setEditStatus] = useState<'draft' | 'published'>('draft');
  const [editSubject, setEditSubject] = useState('');
  const [editGrade, setEditGrade] = useState('');
  const [editMaterials, setEditMaterials] = useState('');
  const [editRequirements, setEditRequirements] = useState('');
  const [editRawJson, setEditRawJson] = useState('');
  const [uploadedTemplateName, setUploadedTemplateName] = useState('');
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

  const loadIndicators = async () => {
    const res = await fetch('/api/v1/indicators');
    if (res.ok) {
      const data = await res.json();
      setNlsList(data.nls || []);
      setAtmList(data.atm || []);
    }
  };

  const loadPlanDetail = async (id: string) => {
    const res = await fetch(`/api/v1/plans/${id}`);
    if (res.ok) {
      const data = await res.json();
      const p: PlanItem = data.plan;
      const content = (p.content || {}) as Record<string, unknown>;
      const obj = (content.objectives && typeof content.objectives === 'object'
        ? content.objectives
        : {}) as Record<string, unknown>;

      setSelected(p);
      setVersions(data.plan.versions || []);
      setEditTitle(p.title);
      setEditStatus(p.status === 'published' ? 'published' : 'draft');
      setEditSubject(String(content.subject || ''));
      setEditGrade(String(content.grade || ''));
      setEditMaterials(String(content.materials || ''));
      setEditRequirements(String(obj.knowledge || content.requirements || ''));
      setChosenIndicators(
        Array.isArray(content.digitalIndicators)
          ? (content.digitalIndicators as SelectedIndicator[])
          : []
      );
      setUploadedTemplateName(String(content.uploadedTemplateName || ''));
      setEditRawJson(JSON.stringify(content, null, 2));
    }
  };

  useEffect(() => {
    loadPlans();
    loadIndicators();
  }, []);

  const currentIndicatorPool = framework === 'NLS' ? nlsList : atmList;

  const domains = useMemo(() => {
    return Array.from(new Set(currentIndicatorPool.map((i) => i.domain)));
  }, [currentIndicatorPool]);

  const components = useMemo(() => {
    return Array.from(
      new Set(
        currentIndicatorPool
          .filter((i) => !selectedDomain || i.domain === selectedDomain)
          .map((i) => i.component)
      )
    );
  }, [currentIndicatorPool, selectedDomain]);

  const filteredIndicators = useMemo(() => {
    return currentIndicatorPool.filter(
      (i) =>
        (!selectedDomain || i.domain === selectedDomain) &&
        (!selectedComponent || i.component === selectedComponent)
    );
  }, [currentIndicatorPool, selectedDomain, selectedComponent]);

  const toggleIndicator = (ind: IndicatorItem) => {
    const exists = chosenIndicators.some((c) => c.code === ind.code);
    if (exists) {
      setChosenIndicators((prev) => prev.filter((c) => c.code !== ind.code));
    } else {
      setChosenIndicators((prev) => [
        ...prev,
        {
          framework,
          code: ind.code,
          domain: ind.domain,
          component: ind.component,
          requirement: ind.requirement,
        },
      ]);
    }
  };

  const handleTemplateUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedTemplateName(file.name);
    if (file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      const text = await file.text();
      setEditRequirements((prev) => (prev ? prev + '\n' + text.slice(0, 800) : text.slice(0, 800)));
    }
    setNotice(`Đã tải lên mẫu tham khảo: ${file.name}`);
    e.target.value = '';
  };

  const handleNewTemplateUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNewTemplateFile(file.name);
    if (file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      const text = await file.text();
      setNewRequirements((prev) => (prev ? prev + '\n' + text.slice(0, 600) : text.slice(0, 600)));
    }
    e.target.value = '';
  };

  const toggleNewIndicator = (ind: IndicatorItem) => {
    const exists = newIndicators.some((c) => c.code === ind.code);
    if (exists) {
      setNewIndicators((prev) => prev.filter((c) => c.code !== ind.code));
    } else {
      setNewIndicators((prev) => [
        ...prev,
        { framework, code: ind.code, domain: ind.domain, component: ind.component, requirement: ind.requirement },
      ]);
    }
  };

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
            subject: newSubject || 'Tin học',
            grade: newGrade || 'Khối 10',
            schoolYear: '2026-2027',
            materials: newMaterials,
            uploadedTemplateName: newTemplateFile || undefined,
            digitalIndicators: newIndicators,
            items: [{ lessonTitle: newTitle.trim(), periods: newPeriods, week: 'Tuần 1', equipment: newMaterials }],
          }
        : {
            lessonTitle: newTitle.trim(),
            subject: newSubject || 'Tin học',
            grade: newGrade || '10',
            durationPeriods: newPeriods,
            materials: newMaterials,
            uploadedTemplateName: newTemplateFile || undefined,
            objectives: {
              knowledge: newRequirements || 'Nêu được kiến thức trọng tâm của bài học.',
              competencies: 'Vận dụng kiến thức và năng lực số vào thực tiễn.',
              qualities: 'Chăm chỉ, trách nhiệm.',
            },
            digitalIndicators: newIndicators,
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
      const baseContent = JSON.parse(editRawJson || '{}');
      const existingObj =
        baseContent.objectives && typeof baseContent.objectives === 'object'
          ? baseContent.objectives
          : {};

      const mergedContent = {
        ...baseContent,
        lessonTitle: editTitle,
        subject: editSubject,
        grade: editGrade,
        materials: editMaterials,
        uploadedTemplateName: uploadedTemplateName || undefined,
        digitalIndicators: chosenIndicators,
        objectives: {
          ...existingObj,
          knowledge: editRequirements,
        },
      };

      const res = await fetch(`/api/v1/plans/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle,
          status: editStatus,
          content: mergedContent,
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
      setNotice('Nội dung cấu trúc JSON chưa hợp lệ, vui lòng kiểm tra lại.');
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
        grade: editGrade || '10',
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
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Môn học"
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs"
              />
              <input
                type="text"
                value={newGrade}
                onChange={(e) => setNewGrade(e.target.value)}
                placeholder="Khối lớp"
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs"
              />
              <input
                type="number"
                min={1}
                max={20}
                value={newPeriods}
                onChange={(e) => setNewPeriods(Number(e.target.value))}
                placeholder="Số tiết"
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <input
              type="text"
              value={newMaterials}
              onChange={(e) => setNewMaterials(e.target.value)}
              placeholder="Thiết bị dạy học & Học liệu..."
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
            />
            <textarea
              rows={2}
              value={newRequirements}
              onChange={(e) => setNewRequirements(e.target.value)}
              placeholder="Yêu cầu cần đạt..."
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
            />
            <div className="flex flex-wrap items-center gap-2">
              <label className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer">
                {newTemplateFile ? `Mẫu: ${newTemplateFile}` : 'Tải tập tin mẫu'}
                <input type="file" accept=".docx,.doc,.txt,.md" className="hidden" onChange={handleNewTemplateUpload} />
              </label>
              <button
                type="button"
                onClick={() => setShowNewIndPicker((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 text-xs font-semibold"
              >
                Chọn mã chỉ báo ({newIndicators.length})
              </button>
            </div>
            {showNewIndPicker && (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => { setFramework('NLS'); setSelectedDomain(''); }} className={`px-2 py-1 rounded text-[11px] font-semibold ${framework === 'NLS' ? 'bg-brand-600 text-white' : 'bg-white border'}`}>NLS</button>
                  <button type="button" onClick={() => { setFramework('ATM'); setSelectedDomain(''); }} className={`px-2 py-1 rounded text-[11px] font-semibold ${framework === 'ATM' ? 'bg-brand-600 text-white' : 'bg-white border'}`}>An toàn mạng</button>
                </div>
                <select value={selectedDomain} onChange={(e) => setSelectedDomain(e.target.value)} className="w-full px-2 py-1 rounded bg-white border border-slate-200 text-[11px]">
                  <option value="">-- Miền năng lực --</option>
                  {domains.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {filteredIndicators.map((ind) => (
                    <label key={ind.id} className="flex items-start gap-1.5 text-[11px] cursor-pointer">
                      <input type="checkbox" checked={newIndicators.some((c) => c.code === ind.code)} onChange={() => toggleNewIndicator(ind)} className="mt-0.5" />
                      <span><strong>{ind.code}</strong>: {ind.requirement}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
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

        {/* Right: Structured Editor + NLS/ATM Selector */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6">
          {selected ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-xs font-semibold text-brand-700">{selected.templateVersion.template.name}</span>
                  <h2 className="font-display font-bold text-xl text-slate-900">{selected.title}</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer">
                    Tải lên mẫu (.docx/.txt)
                    <input type="file" accept=".docx,.doc,.txt,.md" className="hidden" onChange={handleTemplateUpload} />
                  </label>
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

              {uploadedTemplateName && (
                <div className="text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                  Mẫu đính kèm: <strong>{uploadedTemplateName}</strong>
                </div>
              )}

              {notice && (
                <div className="px-4 py-2.5 rounded-xl bg-brand-50 border border-brand-200 text-brand-800 text-xs">
                  {notice}
                </div>
              )}

              {/* Basic Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tên bài dạy / Kế hoạch</label>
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
                  <label className="block text-xs font-medium text-slate-600 mb-1">Khối lớp</label>
                  <input
                    type="text"
                    value={editGrade}
                    onChange={(e) => setEditGrade(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Thiết bị dạy học & Học liệu</label>
                  <input
                    type="text"
                    value={editMaterials}
                    onChange={(e) => setEditMaterials(e.target.value)}
                    placeholder="VD: Máy chiếu, phòng máy tính, phiếu học tập..."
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

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Yêu cầu cần đạt (Kiến thức / Mục tiêu chính)</label>
                <textarea
                  rows={3}
                  value={editRequirements}
                  onChange={(e) => setEditRequirements(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              {/* NLS & Cyber Safety Indicator Picker */}
              <div className="rounded-2xl border border-brand-200 bg-brand-50/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm text-brand-900">
                    Tích hợp Mã chỉ báo Năng lực số (CV 3456) & An toàn mạng
                  </h3>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setFramework('NLS');
                        setSelectedDomain('');
                        setSelectedComponent('');
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                        framework === 'NLS' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
                      }`}
                    >
                      Năng lực số ({nlsList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFramework('ATM');
                        setSelectedDomain('');
                        setSelectedComponent('');
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                        framework === 'ATM' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
                      }`}
                    >
                      An toàn mạng ({atmList.length})
                    </button>
                  </div>
                </div>

                {/* Cascading Dropdowns: Miền năng lực -> Năng lực thành phần */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={selectedDomain}
                    onChange={(e) => {
                      setSelectedDomain(e.target.value);
                      setSelectedComponent('');
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                  >
                    <option value="">-- Chọn Miền năng lực --</option>
                    {domains.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>

                  <select
                    value={selectedComponent}
                    onChange={(e) => setSelectedComponent(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                  >
                    <option value="">-- Chọn Năng lực thành phần --</option>
                    {components.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                {/* Matching Indicators */}
                <div className="max-h-44 overflow-y-auto space-y-1.5 bg-white rounded-xl border border-slate-200 p-2.5">
                  {filteredIndicators.map((ind) => {
                    const checked = chosenIndicators.some((c) => c.code === ind.code);
                    return (
                      <label
                        key={ind.id}
                        className="flex items-start gap-2 p-1.5 rounded-lg hover:bg-brand-50/60 cursor-pointer text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleIndicator(ind)}
                          className="mt-0.5"
                        />
                        <span>
                          <strong className="text-brand-700">{ind.code}</strong> ({ind.level}): {ind.requirement}
                        </span>
                      </label>
                    );
                  })}
                  {filteredIndicators.length === 0 && (
                    <p className="text-xs text-slate-400 text-center py-3">Không có mã chỉ báo phù hợp.</p>
                  )}
                </div>

                {/* Selected Chips */}
                {chosenIndicators.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-slate-700">
                      Đã chọn ({chosenIndicators.length} mã):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {chosenIndicators.map((c) => (
                        <span
                          key={c.code}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-brand-200 text-xs text-slate-700"
                        >
                          <strong className="text-brand-700">{c.code}</strong>
                          <button
                            type="button"
                            onClick={() => setChosenIndicators((prev) => prev.filter((x) => x.code !== c.code))}
                            className="text-slate-400 hover:text-red-600"
                          >
                            ✕
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* AI Draft Box */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Nhập chủ đề để AI gợi ý giáo án chi tiết..."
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

              <details className="text-xs text-slate-600">
                <summary className="cursor-pointer font-semibold text-slate-700 mb-2">
                  Xem / Chỉnh sửa cấu trúc JSON chi tiết ({selected.templateVersion.template.code})
                </summary>
                <textarea
                  rows={8}
                  value={editRawJson}
                  onChange={(e) => setEditRawJson(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs"
                />
              </details>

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

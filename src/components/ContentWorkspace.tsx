'use client';

import React, { useEffect, useMemo, useState } from 'react';
import WorkspaceHeader from './WorkspaceHeader';
import type { ClientUser } from './HomeClient';

interface ContentTool {
  id: string;
  name: string;
  category: string;
  description: string;
  url: string;
  logoUrl?: string | null;
  badgeColor: string;
  educationLevels: string[];
  materialTypeIds: string[];
}

interface MaterialType {
  id: string;
  code: string;
  name: string;
  description: string;
  icon: string;
  educationLevels: string[];
}

interface DesignPackageData {
  ideaAndGoals: string[];
  outline: string[];
  externalPrompts: { tool: string; title: string; prompt: string }[];
  recommendedTools: { name: string; steps: string[] }[];
  digitalCompetencies: string[];
  safetyNotes: string[];
}

interface SavedPackageRow {
  id: string;
  lessonInfo: {
    educationLevel: string;
    gradeOrAge: string;
    subjectOrDomain: string;
    topic: string;
    goals?: string;
    duration?: string;
  };
  materialTypeId: string;
  materialTypeName: string;
  packageJson: DesignPackageData;
  createdAt: string;
}

const LEVELS = ['Mầm non', 'Tiểu học', 'THCS', 'THPT'] as const;

const BADGE_CLASSES: Record<string, string> = {
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  purple: 'bg-purple-50 text-purple-700 border-purple-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function ContentWorkspace({ user }: { user: ClientUser }) {
  const [activeTab, setActiveTab] = useState<'assistant' | 'tools'>('assistant');
  const [tools, setTools] = useState<ContentTool[]>([]);
  const [materialTypes, setMaterialTypes] = useState<MaterialType[]>([]);
  const [savedPackages, setSavedPackages] = useState<SavedPackageRow[]>([]);

  // Stepper state
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [educationLevel, setEducationLevel] = useState<typeof LEVELS[number]>('THCS');
  const [gradeOrAge, setGradeOrAge] = useState('Lớp 8');
  const [subjectOrDomain, setSubjectOrDomain] = useState('Tin học');
  const [topic, setTopic] = useState('');
  const [goals, setGoals] = useState('');
  const [duration, setDuration] = useState('1 tiết (45 phút)');
  const [selectedMaterialType, setSelectedMaterialType] = useState<MaterialType | null>(null);

  const [generating, setGenerating] = useState(false);
  const [generatedPackage, setGeneratedPackage] = useState<DesignPackageData | null>(null);
  const [matchedTools, setMatchedTools] = useState<{ id: string; name: string; url: string }[]>([]);
  const [notice, setNotice] = useState<{ text: string; type: 'info' | 'error' } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Tools tab filters
  const [toolLevelFilter, setToolLevelFilter] = useState<string>('Tất cả');
  const [toolSearch, setToolSearch] = useState('');

  const loadInitial = async () => {
    const [tRes, mRes, pRes] = await Promise.all([
      fetch('/api/v1/content-tools'),
      fetch('/api/v1/material-types'),
      fetch('/api/v1/design-packages'),
    ]);
    if (tRes.ok) setTools((await tRes.json()).tools || []);
    if (mRes.ok) setMaterialTypes((await mRes.json()).materialTypes || []);
    if (pRes.ok) setSavedPackages((await pRes.json()).packages || []);
  };

  useEffect(() => {
    loadInitial();
  }, []);

  const filteredMaterialTypes = useMemo(() => {
    return materialTypes.filter((mt) => {
      const levels = Array.isArray(mt.educationLevels) ? mt.educationLevels : [];
      return levels.length === 0 || levels.includes(educationLevel);
    });
  }, [materialTypes, educationLevel]);

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    return tools.filter((t) => {
      const levels = Array.isArray(t.educationLevels) ? t.educationLevels : [];
      if (toolLevelFilter !== 'Tất cả' && levels.length > 0 && !levels.includes(toolLevelFilter)) {
        return false;
      }
      if (q) {
        return (
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tools, toolLevelFilter, toolSearch]);

  const callGenerateApi = async () => {
    if (!selectedMaterialType) {
      setNotice({ text: 'Vui lòng chọn loại học liệu ở Bước 2.', type: 'error' });
      return;
    }
    setGenerating(true);
    setNotice(null);
    setStep(3);
    try {
      const res = await fetch('/api/v1/design-packages/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          educationLevel,
          gradeOrAge,
          subjectOrDomain,
          topic,
          goals: goals || undefined,
          duration: duration || undefined,
          materialTypeId: selectedMaterialType.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ text: data.message || 'Không thể sinh gói thiết kế.', type: 'error' });
      } else {
        setGeneratedPackage(data.packageJson);
        setMatchedTools(data.matchedTools || []);
      }
    } catch {
      setNotice({ text: 'Lỗi kết nối hoặc quá thời gian phản hồi từ AI.', type: 'error' });
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerate = () => {
    if (!confirm('Tạo lại gói thiết kế sẽ gọi AI một lần nữa và tính vào hạn mức trong ngày. Bạn chắc chắn muốn tiếp tục?')) {
      return;
    }
    callGenerateApi();
  };

  const handleSavePackage = async () => {
    if (!generatedPackage || !selectedMaterialType) return;
    const res = await fetch('/api/v1/design-packages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lessonInfo: { educationLevel, gradeOrAge, subjectOrDomain, topic, goals, duration },
        materialTypeId: selectedMaterialType.id,
        materialTypeName: selectedMaterialType.name,
        packageJson: generatedPackage,
      }),
    });
    if (res.ok) {
      setNotice({ text: 'Đã lưu vào "Gói thiết kế của tôi".', type: 'info' });
      loadInitial();
    } else {
      setNotice({ text: 'Không thể lưu gói thiết kế.', type: 'error' });
    }
  };

  const handleExportDocx = async () => {
    if (!generatedPackage || !selectedMaterialType) return;
    const res = await fetch('/api/v1/design-packages/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lessonInfo: { educationLevel, gradeOrAge, subjectOrDomain, topic, goals, duration },
        materialTypeName: selectedMaterialType.name,
        packageJson: generatedPackage,
      }),
    });
    if (!res.ok) {
      setNotice({ text: 'Lỗi xuất file DOCX.', type: 'error' });
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Goi-thiet-ke-${topic || 'hoc-lieu'}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const copyAllPackage = () => {
    if (!generatedPackage) return;
    const fullText = [
      `GÓI THIẾT KẾ HỌC LIỆU: ${selectedMaterialType?.name || ''} — ${topic}`,
      `1. Ý tưởng & Mục tiêu:\n- ${(generatedPackage.ideaAndGoals || []).join('\n- ')}`,
      `2. Dàn ý / Khung kịch bản:\n- ${(generatedPackage.outline || []).join('\n- ')}`,
      `3. Prompt mẫu:\n${(generatedPackage.externalPrompts || []).map((p) => `[${p.tool}] ${p.title}: ${p.prompt}`).join('\n')}`,
      `4. Công cụ đề xuất:\n${(generatedPackage.recommendedTools || []).map((t) => `${t.name}: ${t.steps.join(' -> ')}`).join('\n')}`,
      `5. Năng lực số phát triển:\n- ${(generatedPackage.digitalCompetencies || []).join('\n- ')}`,
      `6. Lưu ý an toàn số & bản quyền:\n- ${(generatedPackage.safetyNotes || []).join('\n- ')}`,
    ].join('\n\n');
    copyText('all', fullText);
  };

  const openSavedPackage = (pkg: SavedPackageRow) => {
    setEducationLevel((pkg.lessonInfo.educationLevel as typeof LEVELS[number]) || 'THCS');
    setGradeOrAge(pkg.lessonInfo.gradeOrAge || '');
    setSubjectOrDomain(pkg.lessonInfo.subjectOrDomain || '');
    setTopic(pkg.lessonInfo.topic || '');
    setGoals(pkg.lessonInfo.goals || '');
    setDuration(pkg.lessonInfo.duration || '');
    const mt = materialTypes.find((m) => m.id === pkg.materialTypeId) || {
      id: pkg.materialTypeId,
      code: 'custom',
      name: pkg.materialTypeName,
      description: '',
      icon: 'sparkles',
      educationLevels: [],
    };
    setSelectedMaterialType(mt);
    setGeneratedPackage(pkg.packageJson);
    setStep(3);
    setNotice({ text: `Đang xem lại gói đã lưu: "${pkg.lessonInfo.topic}" (0 token AI).`, type: 'info' });
  };

  const deleteSavedPackage = async (id: string) => {
    if (!confirm('Xóa gói thiết kế đã lưu này?')) return;
    await fetch(`/api/v1/design-packages/${id}`, { method: 'DELETE' });
    loadInitial();
  };

  const findToolUrl = (toolName: string) => {
    const lower = toolName.toLowerCase();
    const match =
      matchedTools.find((t) => t.name.toLowerCase().includes(lower) || lower.includes(t.name.toLowerCase())) ||
      tools.find((t) => t.name.toLowerCase().includes(lower) || lower.includes(t.name.toLowerCase()));
    return match?.url || null;
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <WorkspaceHeader user={user} />

      <div className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-4">
          <div>
            <h1 className="font-display font-bold text-xl text-slate-900">Trợ lý Soạn thảo Nội dung & Học liệu số</h1>
            <p className="text-xs text-slate-500">
              Hỗ trợ giáo viên ứng dụng năng lực số để thiết kế, soạn thảo nội dung và học liệu dạy học.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTab('assistant')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'assistant' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-brand-50'
              }`}
            >
              Trợ lý thiết kế học liệu
            </button>
            <button
              onClick={() => setActiveTab('tools')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'tools' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-brand-50'
              }`}
            >
              Công cụ nội dung số phổ biến ({tools.length})
            </button>
          </div>
        </div>

        {notice && (
          <div
            className={`px-4 py-3 rounded-xl text-xs sm:text-sm border ${
              notice.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-brand-50 border-brand-200 text-brand-800'
            }`}
          >
            {notice.text}
          </div>
        )}

        {activeTab === 'assistant' ? (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Main Stepper Area */}
            <div className="lg:col-span-3 space-y-5">
              {/* Stepper Header */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                {[
                  { n: 1, label: 'Bước 1: Thông tin bài dạy' },
                  { n: 2, label: 'Bước 2: Chọn loại học liệu' },
                  { n: 3, label: 'Bước 3: Gói thiết kế' },
                ].map((s) => (
                  <button
                    key={s.n}
                    type="button"
                    onClick={() => {
                      if (s.n === 1 || (s.n === 2 && topic.trim()) || (s.n === 3 && generatedPackage)) {
                        setStep(s.n as 1 | 2 | 3);
                      }
                    }}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      step === s.n
                        ? 'bg-brand-600 text-white'
                        : step > s.n
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center font-bold">{s.n}</span>
                    <span>{s.label}</span>
                  </button>
                ))}
              </div>

              {/* STEP 1 */}
              {step === 1 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <h2 className="font-display font-bold text-lg text-slate-900">Bước 1: Nhập thông tin bài dạy</h2>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Cấp học *</label>
                      <select
                        value={educationLevel}
                        onChange={(e) => {
                          const lv = e.target.value as typeof LEVELS[number];
                          setEducationLevel(lv);
                          setSelectedMaterialType(null);
                          if (lv === 'Mầm non') {
                            setGradeOrAge('5–6 tuổi');
                            setSubjectOrDomain('Phát triển nhận thức');
                          }
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                      >
                        {LEVELS.map((lv) => (
                          <option key={lv} value={lv}>{lv}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {educationLevel === 'Mầm non' ? 'Độ tuổi *' : 'Lớp *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={gradeOrAge}
                        onChange={(e) => setGradeOrAge(e.target.value)}
                        placeholder={educationLevel === 'Mầm non' ? 'VD: 4–5 tuổi' : 'VD: Lớp 8'}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {educationLevel === 'Mầm non' ? 'Lĩnh vực phát triển *' : 'Môn học *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={subjectOrDomain}
                        onChange={(e) => setSubjectOrDomain(e.target.value)}
                        placeholder={educationLevel === 'Mầm non' ? 'VD: Phát triển ngôn ngữ' : 'VD: Tin học'}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Tên bài / Chủ đề *</label>
                      <input
                        type="text"
                        required
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="VD: Phòng tránh lừa đảo trực tuyến / An toàn giao thông..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Thời lượng (tùy chọn)</label>
                      <input
                        type="text"
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        placeholder="VD: 1 tiết (45 phút)"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Mục tiêu hoặc ghi chú thêm (tùy chọn)</label>
                    <textarea
                      rows={2}
                      value={goals}
                      onChange={(e) => setGoals(e.target.value)}
                      placeholder="VD: Học sinh nhận biết được dấu hiệu link lạ và biết cách báo cáo..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!topic.trim() || !gradeOrAge.trim() || !subjectOrDomain.trim()}
                      onClick={() => setStep(2)}
                      className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-semibold"
                    >
                      Tiếp theo: Chọn loại học liệu →
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2 */}
              {step === 2 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display font-bold text-lg text-slate-900">
                        Bước 2: Chọn loại học liệu ({educationLevel})
                      </h2>
                      <p className="text-xs text-slate-500">AI chỉ tạo bản định hướng thiết kế ngắn gọn để thầy cô chủ động thực hiện bằng công cụ số.</p>
                    </div>
                    <button onClick={() => setStep(1)} className="text-xs font-semibold text-slate-600 hover:underline">
                      ← Quay lại Bước 1
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {filteredMaterialTypes.map((mt) => {
                      const active = selectedMaterialType?.id === mt.id;
                      return (
                        <button
                          key={mt.id}
                          type="button"
                          onClick={() => setSelectedMaterialType(mt)}
                          className={`text-left p-4 rounded-2xl border transition-all ${
                            active
                              ? 'bg-brand-50 border-brand-500 ring-2 ring-brand-500/20'
                              : 'bg-slate-50 border-slate-200 hover:border-brand-300'
                          }`}
                        >
                          <div className="font-display font-bold text-sm text-slate-900">{mt.name}</div>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{mt.description}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      disabled={!selectedMaterialType || generating}
                      onClick={callGenerateApi}
                      className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm"
                    >
                      {generating ? 'AI đang lập gói thiết kế...' : 'Tạo Gói thiết kế học liệu ✨'}
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3 */}
              {step === 3 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <span className="text-xs font-bold text-brand-700">{selectedMaterialType?.name} · {educationLevel} ({gradeOrAge})</span>
                      <h2 className="font-display font-bold text-xl text-slate-900">{topic}</h2>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => setStep(2)} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold">
                        Đổi loại học liệu
                      </button>
                      <button onClick={handleRegenerate} disabled={generating} className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold">
                        Tạo lại
                      </button>
                      {generatedPackage && (
                        <>
                          <button onClick={copyAllPackage} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold">
                            {copiedKey === 'all' ? '✓ Đã sao chép' : 'Sao chép toàn bộ'}
                          </button>
                          <button onClick={handleExportDocx} className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">
                            Xuất DOCX
                          </button>
                          <button onClick={handleSavePackage} className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">
                            Lưu vào Gói của tôi
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {generating ? (
                    <div className="py-16 text-center space-y-2">
                      <div className="text-sm font-semibold text-brand-700">Đang phân tích bài dạy và tạo Gói thiết kế định hướng...</div>
                      <p className="text-xs text-slate-500">Vui lòng chờ vài giây.</p>
                    </div>
                  ) : generatedPackage ? (
                    <div className="space-y-5">
                      {/* a. Ý tưởng & Mục tiêu */}
                      <div className="p-4 rounded-2xl bg-brand-50/50 border border-brand-100 space-y-2">
                        <h3 className="font-display font-bold text-sm text-brand-900">a. Ý tưởng học liệu & Mục tiêu</h3>
                        <ul className="space-y-1 text-xs sm:text-sm text-slate-700 list-disc pl-5">
                          {(generatedPackage.ideaAndGoals || []).map((line, i) => <li key={i}>{line}</li>)}
                        </ul>
                      </div>

                      {/* b. Dàn ý / Khung kịch bản */}
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <h3 className="font-display font-bold text-sm text-slate-900">b. Dàn ý / Khung kịch bản</h3>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 list-disc pl-5">
                          {(generatedPackage.outline || []).map((line, i) => <li key={i}>{line}</li>)}
                        </ul>
                      </div>

                      {/* c. Prompt mẫu dán vào công cụ AI ngoài */}
                      <div className="space-y-2.5">
                        <h3 className="font-display font-bold text-sm text-slate-900">c. Prompt mẫu cho công cụ AI ngoài (Canva, ChatGPT, Gemini...)</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {(generatedPackage.externalPrompts || []).map((p, idx) => (
                            <div key={idx} className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between gap-2">
                              <div className="space-y-1">
                                <div className="text-xs font-bold text-brand-700">[{p.tool}] {p.title}</div>
                                <p className="text-xs text-slate-700 leading-relaxed">{p.prompt}</p>
                              </div>
                              <button
                                onClick={() => copyText(`p-${idx}`, p.prompt)}
                                className="self-end px-3 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-semibold"
                              >
                                {copiedKey === `p-${idx}` ? '✓ Đã sao chép' : 'Sao chép'}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* d. Công cụ đề xuất */}
                      <div className="space-y-2.5">
                        <h3 className="font-display font-bold text-sm text-slate-900">d. Công cụ đề xuất & Các bước thực hiện</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {(generatedPackage.recommendedTools || []).map((t, idx) => {
                            const url = findToolUrl(t.name);
                            return (
                              <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-sm text-slate-900">{t.name}</span>
                                  {url && (
                                    <a
                                      href={url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="px-2.5 py-1 rounded-lg bg-brand-600 text-white text-[11px] font-semibold"
                                    >
                                      Mở công cụ ↗
                                    </a>
                                  )}
                                </div>
                                <ol className="list-decimal pl-4 space-y-1 text-xs text-slate-700">
                                  {(t.steps || []).map((st, sIdx) => <li key={sIdx}>{st}</li>)}
                                </ol>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* e & f */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-2">
                          <h3 className="font-display font-bold text-sm text-emerald-900">
                            e. Thành phần Năng lực số (TT 02/2025, CV 3456)
                          </h3>
                          <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                            {(generatedPackage.digitalCompetencies || []).map((c, i) => <li key={i}>{c}</li>)}
                          </ul>
                        </div>
                        <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2">
                          <h3 className="font-display font-bold text-sm text-amber-900">
                            f. Lưu ý An toàn số, Bản quyền & Lứa tuổi
                          </h3>
                          <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4">
                            {(generatedPackage.safetyNotes || []).map((s, i) => <li key={i}>{s}</li>)}
                          </ul>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="py-12 text-center text-xs text-slate-400">
                      Chưa có gói thiết kế. Hãy quay lại Bước 2 để tạo mới.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Sidebar: Gói thiết kế của tôi */}
            <aside className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-4 space-y-3 h-fit">
              <h3 className="font-display font-bold text-sm text-slate-900">
                Gói thiết kế của tôi ({savedPackages.length})
              </h3>
              <p className="text-[11px] text-slate-500">Xem lại gói đã lưu không tốn lượt AI.</p>
              <div className="space-y-2 max-h-[520px] overflow-y-auto">
                {savedPackages.map((pkg) => (
                  <div key={pkg.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="text-[11px] font-semibold text-brand-700">
                      {pkg.materialTypeName} · {pkg.lessonInfo.educationLevel}
                    </div>
                    <div className="text-xs font-bold text-slate-900 line-clamp-2">{pkg.lessonInfo.topic}</div>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        onClick={() => openSavedPackage(pkg)}
                        className="text-[11px] font-semibold text-brand-600 hover:underline"
                      >
                        Mở xem lại
                      </button>
                      <button
                        onClick={() => deleteSavedPackage(pkg.id)}
                        className="text-[11px] text-red-600 hover:underline"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
                {savedPackages.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-6">Chưa lưu gói thiết kế nào.</p>
                )}
              </div>
            </aside>
          </div>
        ) : (
          /* TAB 2: POPULAR DIGITAL TOOLS FROM DATABASE */
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {['Tất cả', ...LEVELS].map((lv) => (
                  <button
                    key={lv}
                    onClick={() => setToolLevelFilter(lv)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                      toolLevelFilter === lv ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-brand-50'
                    }`}
                  >
                    {lv}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={toolSearch}
                onChange={(e) => setToolSearch(e.target.value)}
                placeholder="Tìm công cụ (Canva, PhET, Heyzine...)..."
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm min-w-[240px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredTools.map((tool) => {
                const badgeClass = BADGE_CLASSES[tool.badgeColor] || BADGE_CLASSES.blue;
                return (
                  <div
                    key={tool.id}
                    className="bg-white rounded-2xl border border-slate-200 hover:border-brand-300 p-5 flex flex-col justify-between space-y-4 transition-all shadow-sm"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeClass}`}>
                          {tool.category}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-lg text-slate-900">{tool.name}</h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{tool.description}</p>
                    </div>
                    <a
                      href={tool.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-brand-600 text-white text-xs font-semibold transition-colors"
                    >
                      <span>Mở công cụ</span>
                      <span>↗</span>
                    </a>
                  </div>
                );
              })}
              {filteredTools.length === 0 && (
                <div className="col-span-full text-center py-10 text-sm text-slate-400">
                  Không tìm thấy công cụ phù hợp bộ lọc.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import WorkspaceHeader from './WorkspaceHeader';
import type { ClientUser } from './HomeClient';

interface QuestionItem {
  id: string;
  source: string;
  reviewStatus: string;
  cognitiveLevel?: string | null;
  content: {
    prompt?: string;
    options?: string[];
    answer?: string;
    explanation?: string;
  };
  questionType: { code: string; name: string };
}

interface ExamItem {
  id: string;
  title: string;
  items: { id: string }[];
}

interface DigitalTool {
  name: string;
  category: string;
  description: string;
  url: string;
}

const POPULAR_TOOLS: DigitalTool[] = [
  {
    name: 'Canva',
    category: 'Thiết kế học liệu',
    description: 'Thiết kế slide bài giảng, infographic, poster và phiếu học tập trực quan.',
    url: 'https://www.canva.com',
  },
  {
    name: 'ChatGPT',
    category: 'Trợ lý AI',
    description: 'Hỗ trợ lên ý tưởng bài dạy, soạn câu hỏi trắc nghiệm và tóm tắt tài liệu.',
    url: 'https://chatgpt.com',
  },
  {
    name: 'Claude AI',
    category: 'Trợ lý AI',
    description: 'Phân tích văn bản chuyên sâu, biên soạn giáo án và gợi ý hoạt động sư phạm.',
    url: 'https://claude.ai',
  },
  {
    name: 'Google Gemini',
    category: 'Trợ lý AI',
    description: 'Trợ lý AI đa phương tiện kết nối mượt với Google Docs, Slides và Drive.',
    url: 'https://gemini.google.com',
  },
  {
    name: 'Heyzine Flipbooks',
    category: 'Sách điện tử tương tác',
    description: 'Chuyển đổi file PDF thành sách lật trang số sinh động có thể nhúng vào bài giảng.',
    url: 'https://heyzine.com',
  },
  {
    name: 'Dạy học số (Lophoc.net)',
    category: 'Dạy học số',
    description: 'Nền tảng hỗ trợ dạy học số, chia sẻ học liệu và tương tác học tập trực tuyến.',
    url: 'https://lophoc.net',
  },
  {
    name: 'Mô phỏng PhET',
    category: 'Mô phỏng thí nghiệm',
    description: 'Kho thí nghiệm mô phỏng tương tác miễn phí cho Toán, Lý, Hóa, Sinh (tiếng Việt).',
    url: 'https://phet.colorado.edu/vi/',
  },
  {
    name: 'Gamma App',
    category: 'Slide AI',
    description: 'Tạo bài thuyết trình và trang nội dung bài giảng hiện đại chỉ từ dàn ý.',
    url: 'https://gamma.app',
  },
  {
    name: 'Quizizz',
    category: 'Trắc nghiệm tương tác',
    description: 'Tạo bộ câu hỏi trắc nghiệm gamification giúp học sinh ôn tập hứng thú.',
    url: 'https://quizizz.com',
  },
  {
    name: 'Kahoot!',
    category: 'Trắc nghiệm trực tiếp',
    description: 'Tổ chức trò chơi đố vui trắc nghiệm theo thời gian thực ngay tại lớp học.',
    url: 'https://kahoot.com',
  },
];

export default function ContentWorkspace({ user }: { user: ClientUser }) {
  const [activeTab, setActiveTab] = useState<'questions' | 'tools'>('questions');
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'draft'>('all');

  // Structured MCQ form
  const [qType, setQType] = useState<'single_choice' | 'multiple_choice' | 'true_false'>('single_choice');
  const [cognitiveLevel, setCognitiveLevel] = useState('Biết');
  const [prompt, setPrompt] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [answer, setAnswer] = useState('A');
  const [explanation, setExplanation] = useState('');

  // AI form
  const [aiTopic, setAiTopic] = useState('');
  const [aiCount, setAiCount] = useState(3);

  const [examTitle, setExamTitle] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    const [qRes, eRes] = await Promise.all([fetch('/api/v1/questions'), fetch('/api/v1/exams')]);
    if (qRes.ok) {
      const qData = await qRes.json();
      setQuestions(qData.questions || []);
    }
    if (eRes.ok) {
      const eData = await eRes.json();
      setExams(eData.exams || []);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || busy) return;
    setBusy(true);
    setNotice('');

    const options =
      qType === 'true_false'
        ? ['A. Đúng', 'B. Sai']
        : [
            optA.trim() ? `A. ${optA.trim()}` : '',
            optB.trim() ? `B. ${optB.trim()}` : '',
            optC.trim() ? `C. ${optC.trim()}` : '',
            optD.trim() ? `D. ${optD.trim()}` : '',
          ].filter(Boolean);

    const res = await fetch('/api/v1/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionTypeCode: qType,
        cognitiveLevel,
        prompt: prompt.trim(),
        options,
        answer: answer.trim(),
        explanation: explanation.trim(),
      }),
    });
    setBusy(false);
    if (res.ok) {
      setPrompt('');
      setOptA('');
      setOptB('');
      setOptC('');
      setOptD('');
      setExplanation('');
      await loadData();
      setNotice('Đã thêm câu hỏi trắc nghiệm mới (trạng thái Nháp).');
    } else {
      const err = await res.json();
      setNotice(err.message || 'Lỗi tạo câu hỏi.');
    }
  };

  const handleAiGenerate = async () => {
    if (!aiTopic.trim() || busy) return;
    setBusy(true);
    setNotice('');
    const res = await fetch('/api/v1/questions/ai-generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: aiTopic.trim(), count: aiCount }),
    });
    setBusy(false);
    if (res.ok) {
      setAiTopic('');
      await loadData();
      setNotice(`AI đã sinh ${aiCount} câu hỏi trắc nghiệm nháp (cần giáo viên duyệt trước khi đưa vào đề).`);
    } else {
      const err = await res.json();
      setNotice(err.message || 'Không thể sinh câu hỏi AI.');
    }
  };

  const handleApprove = async (id: string) => {
    const res = await fetch(`/api/v1/questions/${id}/approve`, { method: 'POST' });
    if (res.ok) await loadData();
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/v1/questions/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      await loadData();
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim() || selectedIds.length === 0) return;
    const res = await fetch('/api/v1/exams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: examTitle.trim(), questionIds: selectedIds }),
    });
    if (res.ok) {
      setExamTitle('');
      setSelectedIds([]);
      await loadData();
      setNotice('Đã tạo đề kiểm tra mới.');
    }
  };

  const handleExportExam = async (exam: ExamItem) => {
    const res = await fetch(`/api/v1/exams/${exam.id}/export`, { method: 'POST' });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exam.title}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredQuestions = questions.filter((q) =>
    statusFilter === 'all' ? true : q.reviewStatus === statusFilter
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <WorkspaceHeader user={user} />

      <div className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-4">
          <div>
            <h1 className="font-display font-bold text-xl text-slate-900">Trợ lý Soạn thảo Nội dung & Học liệu số</h1>
            <p className="text-xs text-slate-500">Tạo câu hỏi trắc nghiệm, ghép đề kiểm tra DOCX và truy cập nhanh các công cụ soạn thảo nội dung số.</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('questions')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'questions' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-brand-50'
              }`}
            >
              Câu hỏi trắc nghiệm & Đề ({questions.length})
            </button>
            <button
              onClick={() => setActiveTab('tools')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === 'tools' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-brand-50'
              }`}
            >
              Công cụ nội dung số phổ biến ({POPULAR_TOOLS.length})
            </button>
          </div>
        </div>

        {notice && (
          <div className="px-4 py-3 rounded-xl bg-brand-50 border border-brand-200 text-brand-800 text-xs sm:text-sm">
            {notice}
          </div>
        )}

        {activeTab === 'questions' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: AI + Structured MCQ Form */}
            <div className="lg:col-span-1 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <h2 className="font-display font-bold text-base text-slate-900">AI Tạo câu hỏi trắc nghiệm</h2>
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Chủ đề (VD: Mạng máy tính & An toàn thông tin)..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600 font-medium">Số câu cần tạo:</span>
                  <select
                    value={aiCount}
                    onChange={(e) => setAiCount(Number(e.target.value))}
                    className="px-3 py-1.5 rounded-xl border border-slate-200"
                  >
                    <option value={3}>3 câu</option>
                    <option value={5}>5 câu</option>
                    <option value={8}>8 câu</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleAiGenerate}
                  disabled={busy || !aiTopic.trim()}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold"
                >
                  {busy ? 'Đang xử lý...' : `AI Sinh ${aiCount} câu hỏi nháp`}
                </button>
              </div>

              <form onSubmit={handleCreateQuestion} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <h2 className="font-display font-bold text-base text-slate-900">Soạn câu hỏi trắc nghiệm</h2>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={qType}
                    onChange={(e) => setQType(e.target.value as 'single_choice' | 'multiple_choice' | 'true_false')}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs"
                  >
                    <option value="single_choice">1 đáp án đúng</option>
                    <option value="multiple_choice">Nhiều đáp án</option>
                    <option value="true_false">Đúng / Sai</option>
                  </select>
                  <select
                    value={cognitiveLevel}
                    onChange={(e) => setCognitiveLevel(e.target.value)}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs"
                  >
                    <option value="Biết">Mức: Biết</option>
                    <option value="Hiểu">Mức: Hiểu</option>
                    <option value="Vận dụng">Mức: Vận dụng</option>
                    <option value="Vận dụng cao">Vận dụng cao</option>
                  </select>
                </div>

                <textarea
                  rows={3}
                  required
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Nhập nội dung câu hỏi..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />

                {qType !== 'true_false' && (
                  <div className="space-y-1.5">
                    <input value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="Đáp án A..." className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs" />
                    <input value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="Đáp án B..." className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs" />
                    <input value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="Đáp án C..." className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs" />
                    <input value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="Đáp án D..." className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs" />
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-slate-600 shrink-0">Đáp án đúng:</label>
                  <input
                    type="text"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder={qType === 'true_false' ? 'A hoặc B' : 'A (hoặc A,C)'}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>

                <input
                  type="text"
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Giải thích đáp án (tùy chọn)..."
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                />

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
                >
                  + Lưu câu hỏi
                </button>
              </form>
            </div>

            {/* Right: Question Bank + Exam Builder */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-lg text-slate-900">
                    Ngân hàng câu hỏi ({filteredQuestions.length})
                  </h2>
                  <div className="flex items-center gap-2">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as 'all' | 'approved' | 'draft')}
                      className="px-2.5 py-1 rounded-xl border border-slate-200 text-xs"
                    >
                      <option value="all">Tất cả</option>
                      <option value="approved">Đã duyệt</option>
                      <option value="draft">Bản nháp</option>
                    </select>
                    <span className="text-xs text-slate-500">Đã chọn: {selectedIds.length} câu</span>
                  </div>
                </div>

                <div className="space-y-3 max-h-[420px] overflow-y-auto">
                  {filteredQuestions.map((q) => (
                    <div key={q.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <label className="flex items-start gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(q.id)}
                            onChange={() => toggleSelect(q.id)}
                            className="mt-1"
                          />
                          <div>
                            <span className="text-sm font-semibold text-slate-900">{q.content?.prompt}</span>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {q.questionType?.name} {q.cognitiveLevel ? `· ${q.cognitiveLevel}` : ''} · Đáp án: <strong>{q.content?.answer || '-'}</strong>
                            </div>
                          </div>
                        </label>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              q.reviewStatus === 'approved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {q.reviewStatus === 'approved' ? 'Đã duyệt' : 'Nháp'}
                          </span>
                          {q.reviewStatus !== 'approved' && (
                            <button
                              onClick={() => handleApprove(q.id)}
                              className="px-2 py-0.5 rounded-lg bg-brand-600 text-white text-[11px] font-semibold"
                            >
                              Duyệt
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(q.id)}
                            className="text-xs text-slate-400 hover:text-red-600 px-1"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                      {Array.isArray(q.content?.options) && q.content.options.length > 0 && (
                        <div className="pl-6 grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs text-slate-600">
                          {q.content.options.map((opt, idx) => (
                            <span key={idx}>{opt}</span>
                          ))}
                        </div>
                      )}
                      {q.content?.explanation && (
                        <div className="pl-6 text-[11px] text-slate-500 italic">
                          Giải thích: {q.content.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                  {filteredQuestions.length === 0 && (
                    <p className="text-xs text-slate-400 text-center py-6">Chưa có câu hỏi nào.</p>
                  )}
                </div>

                <form onSubmit={handleCreateExam} className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    placeholder="Tên đề kiểm tra (từ các câu đã tick chọn)..."
                    className="flex-grow px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={!examTitle.trim() || selectedIds.length === 0}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold"
                  >
                    Tạo đề ({selectedIds.length} câu)
                  </button>
                </form>
              </div>

              {/* Exams List */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <h3 className="font-display font-bold text-base text-slate-900">Đề kiểm tra đã tạo ({exams.length})</h3>
                <div className="space-y-2">
                  {exams.map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div>
                        <p className="font-semibold text-sm text-slate-900">{ex.title}</p>
                        <p className="text-xs text-slate-500">{ex.items.length} câu hỏi</p>
                      </div>
                      <button
                        onClick={() => handleExportExam(ex)}
                        className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                      >
                        Xuất Word (.docx)
                      </button>
                    </div>
                  ))}
                  {exams.length === 0 && (
                    <p className="text-xs text-slate-400">Chưa có đề kiểm tra nào.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* TAB 2: POPULAR DIGITAL CONTENT TOOLS */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {POPULAR_TOOLS.map((tool) => (
              <div
                key={tool.name}
                className="bg-white rounded-2xl border border-slate-200 hover:border-brand-300 p-5 flex flex-col justify-between space-y-4 transition-all shadow-sm"
              >
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[11px] font-semibold border border-brand-100">
                    {tool.category}
                  </span>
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
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

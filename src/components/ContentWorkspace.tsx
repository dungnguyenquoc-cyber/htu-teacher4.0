'use client';

import React, { useEffect, useState } from 'react';
import WorkspaceHeader from './WorkspaceHeader';
import type { ClientUser } from './HomeClient';

interface QuestionItem {
  id: string;
  source: string;
  reviewStatus: string;
  content: {
    prompt?: string;
    options?: string[];
    answer?: string;
  };
  questionType: { code: string; name: string };
}

interface ExamItem {
  id: string;
  title: string;
  items: { id: string }[];
}

export default function ContentWorkspace({ user }: { user: ClientUser }) {
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [prompt, setPrompt] = useState('');
  const [optionsText, setOptionsText] = useState('A. \nB. \nC. \nD. ');
  const [answer, setAnswer] = useState('A');
  const [aiTopic, setAiTopic] = useState('');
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
    const options = optionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch('/api/v1/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionTypeCode: 'single_choice',
        prompt: prompt.trim(),
        options,
        answer,
      }),
    });
    setBusy(false);
    if (res.ok) {
      setPrompt('');
      await loadData();
      setNotice('Đã thêm câu hỏi mới (trạng thái Draft).');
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
      body: JSON.stringify({ topic: aiTopic.trim(), count: 3 }),
    });
    setBusy(false);
    if (res.ok) {
      setAiTopic('');
      await loadData();
      setNotice('AI đã sinh 3 câu hỏi nháp (cần giáo viên duyệt trước khi đưa vào đề).');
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

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <WorkspaceHeader user={user} />

      <div className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {notice && (
          <div className="px-4 py-3 rounded-xl bg-brand-50 border border-brand-200 text-brand-800 text-xs sm:text-sm">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Manual + AI Question Forms */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <h2 className="font-display font-bold text-base text-slate-900">AI Gợi ý câu hỏi nhanh</h2>
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Chủ đề (VD: Thuật toán sắp xếp Tin 8)..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <button
                type="button"
                onClick={handleAiGenerate}
                disabled={busy || !aiTopic.trim()}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold"
              >
                {busy ? 'Đang xử lý...' : 'AI Sinh 3 câu hỏi nháp'}
              </button>
            </div>

            <form onSubmit={handleCreateQuestion} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <h2 className="font-display font-bold text-base text-slate-900">Thêm câu hỏi thủ công</h2>
              <textarea
                rows={3}
                required
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Nhập nội dung câu hỏi..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <textarea
                rows={4}
                value={optionsText}
                onChange={(e) => setOptionsText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
              />
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-600">Đáp án đúng:</label>
                <input
                  type="text"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  className="w-20 px-2 py-1 rounded-lg border border-slate-200 text-sm"
                />
              </div>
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
                  Ngân hàng câu hỏi cá nhân ({questions.length})
                </h2>
                <span className="text-xs text-slate-500">Đã chọn: {selectedIds.length} câu</span>
              </div>

              <div className="space-y-3 max-h-[380px] overflow-y-auto">
                {questions.map((q) => (
                  <div key={q.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(q.id)}
                          onChange={() => toggleSelect(q.id)}
                          className="mt-1"
                        />
                        <span className="text-sm font-semibold text-slate-900">{q.content?.prompt}</span>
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
                  </div>
                ))}
                {questions.length === 0 && (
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
      </div>
    </div>
  );
}

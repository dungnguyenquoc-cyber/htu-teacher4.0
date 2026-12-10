'use client';

import React, { useEffect, useState } from 'react';
import WorkspaceHeader from './WorkspaceHeader';
import type { ClientUser } from './HomeClient';

interface ChatSessionItem {
  id: string;
  title: string;
  moduleCode: string;
  updatedAt: string;
}

interface ChatMessageItem {
  id: string;
  role: string;
  content: string;
  modelCode?: string | null;
  createdAt: string;
}

const SAMPLE_PROMPTS = [
  'Gợi ý 3 hoạt động khởi động hấp dẫn cho tiết dạy môn Tin học THCS.',
  'Cách xử lý tình huống học sinh mất tập trung trong giờ học mà vẫn giữ không khí tích cực?',
  'Hướng dẫn áp dụng Công văn 5512 khi thiết kế hoạt động Luyện tập và Vận dụng.',
];

export default function ChatWorkspace({ user }: { user: ClientUser }) {
  const [sessions, setSessions] = useState<ChatSessionItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [usage, setUsage] = useState<{ usedRequests: number; limitRequests: number } | null>(null);

  const loadSessions = async () => {
    const res = await fetch('/api/v1/chat/sessions');
    if (res.ok) {
      const data = await res.json();
      setSessions(data.sessions || []);
      if (!activeId && data.sessions?.length > 0) {
        setActiveId(data.sessions[0].id);
      }
    }
  };

  const loadUsage = async () => {
    const res = await fetch('/api/v1/me/usage');
    if (res.ok) {
      const data = await res.json();
      setUsage(data.usage);
    }
  };

  const loadMessages = async (sessionId: string) => {
    const res = await fetch(`/api/v1/chat/sessions/${sessionId}`);
    if (res.ok) {
      const data = await res.json();
      setMessages(data.session?.messages || []);
    }
  };

  useEffect(() => {
    loadSessions();
    loadUsage();
  }, []);

  useEffect(() => {
    if (activeId) {
      loadMessages(activeId);
    } else {
      setMessages([]);
    }
  }, [activeId]);

  const createNewSession = async () => {
    setErrorMsg('');
    const res = await fetch('/api/v1/chat/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Cuộc trò chuyện mới', moduleCode: 'ai-qa' }),
    });
    if (res.ok) {
      const data = await res.json();
      setSessions((prev) => [data.session, ...prev]);
      setActiveId(data.session.id);
      setMessages([]);
    }
  };

  const deleteSession = async (id: string) => {
    const res = await fetch(`/api/v1/chat/sessions/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeId === id) {
        setActiveId(null);
        setMessages([]);
      }
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    setErrorMsg('');
    setSending(true);

    let targetSessionId = activeId;
    if (!targetSessionId) {
      const createRes = await fetch('/api/v1/chat/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: input.trim().slice(0, 80), moduleCode: 'ai-qa' }),
      });
      if (!createRes.ok) {
        setErrorMsg('Không thể tạo phiên hội thoại mới.');
        setSending(false);
        return;
      }
      const created = await createRes.json();
      targetSessionId = created.session.id;
      setSessions((prev) => [created.session, ...prev]);
      setActiveId(targetSessionId);
    }

    const contentToSend = input.trim();
    try {
      const res = await fetch(`/api/v1/chat/sessions/${targetSessionId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: contentToSend }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.details?.userMessage) {
          setMessages((prev) => [...prev, data.details.userMessage]);
          setInput('');
        }
        setErrorMsg(data.message || 'Không thể nhận phản hồi từ AI.');
      } else {
        setMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
        setInput('');
        loadSessions();
        loadUsage();
      }
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ.');
    } finally {
      setSending(false);
    }
  };

  const sendFeedback = async (messageId: string, rating: number) => {
    await fetch(`/api/v1/chat/messages/${messageId}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating }),
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <WorkspaceHeader user={user} />

      <div className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar */}
        <aside className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-4 flex flex-col gap-3 h-[calc(100vh-8rem)]">
          <button
            onClick={createNewSession}
            className="w-full py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-sm transition-colors"
          >
            + Hội thoại mới
          </button>

          {usage && (
            <div className="px-3 py-2 rounded-xl bg-brand-50 border border-brand-100 text-xs text-brand-800">
              Hạn mức hôm nay: <strong>{usage.usedRequests}/{usage.limitRequests}</strong> lượt
            </div>
          )}

          <div className="flex-grow overflow-y-auto space-y-1.5">
            {sessions.map((s) => (
              <div
                key={s.id}
                onClick={() => setActiveId(s.id)}
                className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm cursor-pointer transition-colors ${
                  activeId === s.id
                    ? 'bg-brand-50 text-brand-800 font-semibold border border-brand-200'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate">{s.title}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteSession(s.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-xs text-slate-400 hover:text-red-600 px-1"
                  title="Xóa"
                >
                  ✕
                </button>
              </div>
            ))}
            {sessions.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-6">Chưa có lịch sử hội thoại.</p>
            )}
          </div>
        </aside>

        {/* Main Chat Area */}
        <section className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 flex flex-col h-[calc(100vh-8rem)] overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h1 className="font-display font-bold text-lg text-slate-900">Hỏi đáp AI Chuyên môn Sư phạm</h1>
              <p className="text-xs text-slate-500">Nội dung AI chỉ là bản gợi ý tham khảo — giáo viên cần rà soát trước khi sử dụng.</p>
            </div>
          </div>

          <div className="flex-grow overflow-y-auto p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="py-8 text-center max-w-xl mx-auto">
                <p className="text-sm text-slate-600 mb-4">Chọn một gợi ý nhanh hoặc nhập câu hỏi chuyên môn bên dưới:</p>
                <div className="space-y-2">
                  {SAMPLE_PROMPTS.map((p, idx) => (
                    <button
                      key={idx}
                      onClick={() => setInput(p)}
                      className="w-full text-left px-4 py-3 rounded-xl bg-slate-50 hover:bg-brand-50 border border-slate-200 hover:border-brand-200 text-xs sm:text-sm text-slate-700 transition-colors"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-slate-800 border border-slate-200'
                    }`}
                  >
                    {m.content}
                  </div>
                  {m.role === 'assistant' && (
                    <div className="flex items-center gap-2 mt-1 px-1 text-[11px] text-slate-400">
                      <span>AI Draft</span>
                      <button onClick={() => sendFeedback(m.id, 1)} className="hover:text-emerald-600">Hữu ích</button>
                      <button onClick={() => sendFeedback(m.id, -1)} className="hover:text-red-600">Chưa đạt</button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {errorMsg && (
            <div className="mx-6 mb-2 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              {errorMsg}
            </div>
          )}

          <form onSubmit={sendMessage} className="p-4 border-t border-slate-100 flex gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập câu hỏi sư phạm, tình huống lớp học hoặc yêu cầu gợi ý..."
              className="flex-grow px-4 py-2.5 rounded-xl border border-slate-200 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none text-sm"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-semibold text-sm transition-colors"
            >
              {sending ? 'Đang gửi...' : 'Gửi'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

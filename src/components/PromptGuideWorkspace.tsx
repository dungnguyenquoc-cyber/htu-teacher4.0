'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import WorkspaceHeader from './WorkspaceHeader';
import type { ClientUser } from './HomeClient';

interface PromptSample {
  id: string;
  title: string;
  category: string;
  shortDesc?: string | null;
  promptContent: string;
  exampleOutput?: string | null;
}

export default function PromptGuideWorkspace({ user }: { user: ClientUser | null }) {
  const [prompts, setPrompts] = useState<PromptSample[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/prompt-samples')
      .then((r) => r.json())
      .then((d) => setPrompts(d.prompts || []))
      .catch(() => {});
  }, []);

  const categories = ['Tất cả', ...Array.from(new Set(prompts.map((p) => p.category)))];
  const filtered = prompts.filter(
    (p) => selectedCategory === 'Tất cả' || p.category === selectedCategory
  );

  const copyPrompt = async (item: PromptSample) => {
    await navigator.clipboard.writeText(item.promptContent);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {user ? (
        <WorkspaceHeader user={user} />
      ) : (
        <header className="glass-header sticky top-0 z-40 w-full">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-display font-extrabold text-lg text-slate-900">
              <span className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center text-sm">HT</span>
              <span>HT-<span className="text-brand-600">EduHub</span></span>
            </Link>
            <Link href="/" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
              Trang chủ / Đăng nhập
            </Link>
          </div>
        </header>
      )}

      <div className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Section 1: YouTube Lesson Video */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-5 gap-6 items-center">
          <div className="lg:col-span-3">
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 shadow-sm">
              <iframe
                className="w-full h-full"
                src="https://www.youtube.com/embed/LfqTIIxC_fY"
                title="Video giới thiệu kỹ thuật viết câu lệnh Prompt hiệu quả"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div className="mt-2 flex justify-end">
              <a
                href="https://www.youtube.com/watch?v=LfqTIIxC_fY"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                Xem trên YouTube ↗
              </a>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-bold border border-brand-200">
              Bài học giới thiệu
            </span>
            <h1 className="font-display font-extrabold text-2xl text-slate-900 leading-snug">
              Kỹ thuật viết câu lệnh Prompt hiệu quả
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Áp dụng công thức <strong>R – T – C – F</strong> để AI hiểu đúng bối cảnh sư phạm và trả về kết quả sát với thực tế lớp học:
            </p>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
              <li><strong>R (Role):</strong> Đóng vai chuyên gia (VD: Giáo viên Tin học THPT).</li>
              <li><strong>T (Task):</strong> Nhiệm vụ cụ thể (Soạn giáo án 5512, tạo đề trắc nghiệm).</li>
              <li><strong>C (Context):</strong> Bối cảnh (Khối lớp, thời lượng, năng lực học sinh).</li>
              <li><strong>F (Format):</strong> Định dạng đầu ra (Bảng biểu, 4 hoạt động, JSON/Word).</li>
            </ul>
            {user && (
              <Link
                href="/hoi-dap-ai"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
              >
                Thực hành ngay với Hỏi đáp AI →
              </Link>
            )}
          </div>
        </section>

        {/* Section 2: Prompt Samples from Database */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-xl text-slate-900">
                Các câu lệnh (Prompt) thường dùng cho giáo viên
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Nhấn "Sao chép prompt" và thay thế các phần trong dấu ngoặc vuông <code>[...]</code> theo bài dạy của thầy cô.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    selectedCategory === cat
                      ? 'bg-brand-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-brand-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[11px] font-semibold">
                    {item.category}
                  </span>
                  <h3 className="font-display font-bold text-base text-slate-900">{item.title}</h3>
                  {item.shortDesc && <p className="text-xs text-slate-500">{item.shortDesc}</p>}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {item.promptContent}
                  </div>
                  {item.exampleOutput && (
                    <div className="text-[11px] text-slate-500 bg-brand-50/40 px-3 py-2 rounded-lg border border-brand-100">
                      <strong>Ví dụ kết quả:</strong> {item.exampleOutput}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    onClick={() => copyPrompt(item)}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                  >
                    {copiedId === item.id ? '✓ Đã sao chép' : 'Sao chép prompt'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

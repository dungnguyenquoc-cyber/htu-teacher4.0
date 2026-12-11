'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import WorkspaceHeader from './WorkspaceHeader';
import type { ClientUser } from './HomeClient';

interface PromptSample {
  id: string;
  category: string;
  title: string;
  prompt: string;
}

const PROMPT_SAMPLES: PromptSample[] = [
  {
    id: 'p1',
    category: 'Soạn giáo án 5512',
    title: 'Thiết kế chuỗi 4 hoạt động dạy học theo CV 5512',
    prompt:
      'Đóng vai giáo viên giỏi môn [Tên môn], hãy thiết kế kế hoạch bài dạy (Phụ lục IV - Công văn 5512) cho bài "[Tên bài]" lớp [Khối lớp] trong [Số tiết] tiết. Trình bày rõ mục tiêu (Kiến thức, Năng lực, Phẩm chất) và 4 hoạt động: Khởi động, Hình thành kiến thức, Luyện tập, Vận dụng (mỗi hoạt động gồm Mục tiêu, Nội dung, Sản phẩm, Tổ chức thực hiện).',
  },
  {
    id: 'p2',
    category: 'Soạn giáo án 5512',
    title: 'Tích hợp Năng lực số (CV 3456) & An toàn mạng vào bài học',
    prompt:
      'Hãy gợi ý 2 hoạt động học tập cụ thể trong bài "[Tên bài]" môn [Tên môn] lớp [Khối lớp] có tích hợp mã chỉ báo Năng lực số [Mã NLS] và nội dung An toàn mạng [Mã ATM], đảm bảo học sinh được thực hành an toàn và đúng thời lượng trên lớp.',
  },
  {
    id: 'p3',
    category: 'Tạo câu hỏi & Đề',
    title: 'Tạo câu hỏi trắc nghiệm 4 mức độ nhận thức',
    prompt:
      'Hãy soạn 8 câu hỏi trắc nghiệm khách quan (4 lựa chọn A, B, C, D) về chủ đề "[Chủ đề]" lớp [Khối lớp], phân bổ theo 4 mức độ: 3 câu Biết, 2 câu Hiểu, 2 câu Vận dụng, 1 câu Vận dụng cao. Kèm đáp án đúng và giải thích ngắn gọn cho từng câu.',
  },
  {
    id: 'p4',
    category: 'Hoạt động khởi động',
    title: 'Tạo trò chơi khởi động 5 phút không cần nhiều thiết bị',
    prompt:
      'Hãy đề xuất 3 ý tưởng trò chơi khởi động ngắn (tối đa 5 phút) để dẫn dắt vào bài "[Tên bài]" cho học sinh lớp [Khối lớp]. Yêu cầu dễ tổ chức trong lớp học phổ thông, tạo hứng thú và kết nối trực tiếp vào kiến thức mới.',
  },
  {
    id: 'p5',
    category: 'Nhận xét & Phản hồi',
    title: 'Viết nhận xét học bạ/bài làm mang tính khích lệ',
    prompt:
      'Hãy viết 5 mẫu nhận xét tích cực, mang tính xây dựng cho học sinh có kết quả học tập ở mức [Khá / Đạt / Cần cố gắng] ở môn [Tên môn]. Giọng văn sư phạm, ghi nhận điểm mạnh cụ thể và gợi ý 1 hành động cải thiện rõ ràng.',
  },
  {
    id: 'p6',
    category: 'Tóm tắt văn bản',
    title: 'Tóm tắt nhanh văn bản chỉ đạo / thông tư',
    prompt:
      'Hãy tóm tắt văn bản sau thành 5 ý cốt lõi dành cho giáo viên bộ môn, nêu rõ: (1) Đối tượng áp dụng, (2) Điểm mới quan trọng nhất, (3) Việc giáo viên cần thực hiện ngay, (4) Các mốc thời gian cần lưu ý.',
  },
];

export default function PromptGuideWorkspace({ user }: { user: ClientUser | null }) {
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = ['Tất cả', ...Array.from(new Set(PROMPT_SAMPLES.map((p) => p.category)))];
  const filtered = PROMPT_SAMPLES.filter(
    (p) => selectedCategory === 'Tất cả' || p.category === selectedCategory
  );

  const copyPrompt = async (item: PromptSample) => {
    await navigator.clipboard.writeText(item.prompt);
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
        {/* Section 1: Video giới thiệu bài học */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-5 gap-6 items-center">
          <div className="lg:col-span-3">
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 shadow-sm">
              <iframe
                className="w-full h-full"
                src="https://deck.blaze.vn/s/Xz2VX5HHNLOmJpe4hrO8Mw"
                title="Bài giảng kỹ thuật viết câu lệnh Prompt hiệu quả cho giáo viên"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div className="mt-2 flex justify-end">
              <a
                href="https://deck.blaze.vn/s/Xz2VX5HHNLOmJpe4hrO8Mw"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                Mở bài giảng trong tab mới ↗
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

        {/* Section 2: Các câu lệnh thường dùng cho giáo viên */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-xl text-slate-900">
                Các câu lệnh (Prompt) thường dùng cho giáo viên
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Nhấn "Sao chép" và thay thế các phần trong dấu ngoặc vuông <code>[...]</code> theo bài dạy của thầy cô.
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
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {item.prompt}
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    onClick={() => copyPrompt(item)}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                  >
                    {copiedId === item.id ? '✓ Đã sao chép' : 'Sao chép câu lệnh'}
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

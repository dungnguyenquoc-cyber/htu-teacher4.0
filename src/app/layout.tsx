import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-inter',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  weight: ['600', '700', '800'],
  variable: '--font-jakarta',
});

export const metadata: Metadata = {
  title: 'Giáo viên 4.0 | HT-Tech4.0 - Giáo viên làm chủ công nghệ',
  description:
    'Hệ sinh thái trợ lý số toàn diện giúp thầy cô tối ưu hóa công tác soạn giảng, quản lý thời gian và nâng cao hiệu suất chuyên môn trong kỷ nguyên chuyển đổi số.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${inter.variable} ${plusJakarta.variable}`}>
      <body className="min-h-screen flex flex-col selection:bg-brand-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}

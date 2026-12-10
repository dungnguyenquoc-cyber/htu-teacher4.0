export interface ModuleConfigItem {
  id: string;
  title: string;
  shortDesc: string;
  route: string;
  badge: string;
  v1Status: 'active' | 'preview' | 'coming_soon';
  features: string[];
}

export const MODULES_CONFIG: ModuleConfigItem[] = [
  {
    id: 'policy-assistant',
    title: 'Trợ lý chính sách',
    shortDesc: 'Tra cứu văn bản, quy chế, thông tư giáo dục mới nhất.',
    route: '/tro-ly-chinh-sach',
    badge: 'Văn bản & Pháp quy',
    v1Status: 'preview',
    features: [
      'Tra cứu nhanh Thông tư, Nghị định ngành GD&ĐT',
      'Tóm tắt điểm mới quy chế chuyên môn, thi đua',
      'Giải đáp chế độ, chính sách đối với nhà giáo',
    ],
  },
  {
    id: 'digital-classroom',
    title: 'Lớp học số',
    shortDesc: 'Quản lý lớp học, điểm danh, giao bài và theo dõi tiến độ học sinh.',
    route: '/lop-hoc-so',
    badge: 'Sắp ra mắt (V2)',
    v1Status: 'coming_soon',
    features: [
      'Điểm danh thông minh & quản lý hồ sơ học sinh (Giai đoạn 2)',
      'Giao bài tập, chấm điểm và nhận xét trực tuyến (Giai đoạn 2)',
      'Thống kê trực quan kết quả học tập theo tuần/kỳ (Giai đoạn 2)',
    ],
  },
  {
    id: 'lesson-plan',
    title: 'Trợ lý soạn thảo kế hoạch dạy học',
    shortDesc: 'Xây dựng giáo án, phân phối chương trình theo chuẩn Công văn 5512.',
    route: '/ke-hoach-day-hoc',
    badge: 'Chuẩn CV 5512',
    v1Status: 'active',
    features: [
      'Tự động tạo khung giáo án theo chuẩn 5512 (PL III & PL IV)',
      'Gợi ý mục tiêu, năng lực, phẩm chất & hoạt động',
      'Xuất bản nhanh sang định dạng Word (.docx) / PDF',
    ],
  },
  {
    id: 'content-creator',
    title: 'Trợ lý soạn thảo nội dung',
    shortDesc: 'Tạo bài giảng, slide, đề kiểm tra và học liệu đa phương tiện.',
    route: '/soan-thao-noi-dung',
    badge: 'Học liệu số',
    v1Status: 'active',
    features: [
      'Tạo ngân hàng câu hỏi trắc nghiệm & tự luận cá nhân',
      'Xây dựng đề kiểm tra cơ bản từ câu hỏi đã duyệt',
      'Biên soạn dàn ý bài giảng (Slide PPTX ở giai đoạn 2)',
    ],
  },
  {
    id: 'work-schedule',
    title: 'Trợ lý lịch làm việc',
    shortDesc: 'Lập thời khóa biểu, nhắc lịch họp, quản lý công việc cá nhân thông minh.',
    route: '/lich-lam-viec',
    badge: 'Quản lý thời gian',
    v1Status: 'active',
    features: [
      'Thời khóa biểu giảng dạy cá nhân theo tuần',
      'Nhắc lịch họp hội đồng, dự giờ & hạn nộp hồ sơ',
      'Quản lý danh sách công việc ưu tiên hàng ngày',
    ],
  },
  {
    id: 'ai-qa',
    title: 'Hỏi đáp AI',
    shortDesc: 'Giải đáp nhanh mọi thắc mắc chuyên môn, sư phạm và công nghệ 24/7.',
    route: '/hoi-dap-ai',
    badge: 'Trợ lý AI 24/7',
    v1Status: 'active',
    features: [
      'Hỏi đáp tức thì về nghiệp vụ sư phạm & công nghệ',
      'Lưu lịch sử hội thoại và prompt mẫu sư phạm',
      'Sẵn sàng kết nối Gemini API / đa nhà cung cấp AI',
    ],
  },
];

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Giaovien4.0 database...');

  // 1. Roles
  const roles = [
    { code: 'teacher', name: 'Giáo viên', description: 'Giáo viên sử dụng các trợ lý chuyên môn' },
    { code: 'platform_admin', name: 'Quản trị hệ thống', description: 'Quản trị vận hành nền tảng nội bộ' },
  ];

  for (const r of roles) {
    await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description },
      create: r,
    });
  }

  // 2. Permissions
  const permissions = [
    { code: 'chat.use', moduleCode: 'ai-qa', description: 'Sử dụng trợ lý Hỏi đáp AI' },
    { code: 'plan.create', moduleCode: 'lesson-plan', description: 'Tạo kế hoạch dạy học' },
    { code: 'plan.read', moduleCode: 'lesson-plan', description: 'Xem kế hoạch dạy học' },
    { code: 'plan.update', moduleCode: 'lesson-plan', description: 'Cập nhật kế hoạch dạy học' },
    { code: 'plan.export', moduleCode: 'lesson-plan', description: 'Xuất file kế hoạch dạy học' },
    { code: 'question.manage', moduleCode: 'content-creator', description: 'Quản lý ngân hàng câu hỏi' },
    { code: 'calendar.manage', moduleCode: 'work-schedule', description: 'Quản lý lịch làm việc' },
    { code: 'task.manage', moduleCode: 'work-schedule', description: 'Quản lý công việc cá nhân' },
    { code: 'file.manage', moduleCode: 'files', description: 'Quản lý tệp cá nhân' },
    { code: 'admin.users.manage', moduleCode: 'admin', description: 'Quản lý người dùng' },
    { code: 'admin.ai.manage', moduleCode: 'admin', description: 'Cấu hình AI và hạn mức' },
  ];

  for (const p of permissions) {
    await prisma.permission.upsert({
      where: { code: p.code },
      update: { moduleCode: p.moduleCode, description: p.description },
      create: p,
    });
  }

  // Assign teacher permissions
  const teacherRole = await prisma.role.findUnique({ where: { code: 'teacher' } });
  const adminRole = await prisma.role.findUnique({ where: { code: 'platform_admin' } });
  const allPermissions = await prisma.permission.findMany();

  if (teacherRole) {
    const teacherPerms = allPermissions.filter((p) => !p.code.startsWith('admin.'));
    for (const p of teacherPerms) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: teacherRole.id, permissionId: p.id } },
        update: {},
        create: { roleId: teacherRole.id, permissionId: p.id },
      });
    }
  }

  if (adminRole) {
    for (const p of allPermissions) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: adminRole.id, permissionId: p.id } },
        update: {},
        create: { roleId: adminRole.id, permissionId: p.id },
      });
    }
  }

  // 3. Modules (6 modules matching HTML UI)
  const modules = [
    { code: 'policy-assistant', name: 'Trợ lý chính sách', description: 'Tra cứu văn bản, quy chế, thông tư giáo dục mới nhất.', defaultEnabled: true },
    { code: 'digital-classroom', name: 'Lớp học số', description: 'Quản lý lớp học, điểm danh, giao bài và theo dõi tiến độ học sinh (Coming soon).', defaultEnabled: false },
    { code: 'lesson-plan', name: 'Trợ lý soạn thảo kế hoạch dạy học', description: 'Xây dựng giáo án, phân phối chương trình theo chuẩn Công văn 5512.', defaultEnabled: true },
    { code: 'content-creator', name: 'Trợ lý soạn thảo nội dung', description: 'Tạo bài giảng, slide, đề kiểm tra và học liệu đa phương tiện.', defaultEnabled: true },
    { code: 'work-schedule', name: 'Trợ lý lịch làm việc', description: 'Lập thời khóa biểu, nhắc lịch họp, quản lý công việc cá nhân thông minh.', defaultEnabled: true },
    { code: 'ai-qa', name: 'Hỏi đáp AI', description: 'Giải đáp nhanh mọi thắc mắc chuyên môn, sư phạm và công nghệ 24/7.', defaultEnabled: true },
  ];

  for (const m of modules) {
    const mod = await prisma.module.upsert({
      where: { code: m.code },
      update: { name: m.name, description: m.description, defaultEnabled: m.defaultEnabled },
      create: m,
    });

    const existingFlag = await prisma.featureFlag.findFirst({
      where: { moduleId: mod.id, scopeType: 'platform', scopeId: null },
    });

    if (!existingFlag) {
      await prisma.featureFlag.create({
        data: {
          moduleId: mod.id,
          scopeType: 'platform',
          isEnabled: m.defaultEnabled,
          config: { v1Status: m.code === 'digital-classroom' ? 'coming_soon' : 'active' },
        },
      });
    }
  }

  // 4. Plan Templates (PL3_GV & PL4_KHBD)
  const templates = [
    {
      code: 'PL3_GV',
      name: 'Kế hoạch giáo dục của giáo viên (Phụ lục III)',
      description: 'Mẫu kế hoạch giáo dục cá nhân theo Công văn 5512/BGDĐT-GDTrH',
      category: 'teaching_plan',
      legalBasis: 'Công văn 5512/BGDĐT-GDTrH',
      moduleCode: 'lesson-plan',
      schema: {
        type: 'object',
        required: ['schoolName', 'department', 'teacherName', 'subject', 'grade', 'schoolYear', 'items'],
        properties: {
          schoolName: { type: 'string' },
          department: { type: 'string' },
          teacherName: { type: 'string' },
          subject: { type: 'string' },
          grade: { type: 'string' },
          schoolYear: { type: 'string' },
          items: { type: 'array' },
        },
      },
    },
    {
      code: 'PL4_KHBD',
      name: 'Kế hoạch bài dạy / Giáo án (Phụ lục IV)',
      description: 'Mẫu giáo án chi tiết theo Công văn 5512/BGDĐT-GDTrH',
      category: 'lesson_plan',
      legalBasis: 'Công văn 5512/BGDĐT-GDTrH',
      moduleCode: 'lesson-plan',
      schema: {
        type: 'object',
        required: ['lessonTitle', 'subject', 'grade', 'durationPeriods', 'objectives', 'activities'],
        properties: {
          lessonTitle: { type: 'string' },
          subject: { type: 'string' },
          grade: { type: 'string' },
          durationPeriods: { type: 'number' },
          objectives: { type: 'object' },
          activities: { type: 'array' },
        },
      },
    },
  ];

  for (const t of templates) {
    const tpl = await prisma.planTemplate.upsert({
      where: { code: t.code },
      update: { name: t.name, description: t.description, legalBasis: t.legalBasis },
      create: {
        code: t.code,
        name: t.name,
        description: t.description,
        category: t.category,
        legalBasis: t.legalBasis,
        moduleCode: t.moduleCode,
        isActive: true,
      },
    });

    await prisma.planTemplateVersion.upsert({
      where: { templateId_versionNo: { templateId: tpl.id, versionNo: 1 } },
      update: {},
      create: {
        templateId: tpl.id,
        versionNo: 1,
        jsonSchema: t.schema,
        uiSchema: { layout: 'standard' },
        exportLayout: { format: 'docx', paper: 'A4' },
        isPublished: true,
      },
    });
  }

  // 5. Question Types
  const questionTypes = [
    { code: 'single_choice', name: 'Trắc nghiệm 1 đáp án' },
    { code: 'multiple_choice', name: 'Trắc nghiệm nhiều đáp án' },
    { code: 'true_false', name: 'Đúng / Sai' },
    { code: 'short_answer', name: 'Trả lời ngắn' },
    { code: 'essay', name: 'Tự luận' },
  ];

  for (const qt of questionTypes) {
    await prisma.questionType.upsert({
      where: { code: qt.code },
      update: { name: qt.name },
      create: {
        code: qt.code,
        name: qt.name,
        schema: { type: 'object', required: ['prompt'] },
        isActive: true,
      },
    });
  }

  // 6. Sample disabled AI provider (no real secrets)
  await prisma.aiProvider.upsert({
    where: { code: 'gemini' },
    update: {},
    create: {
      code: 'gemini',
      name: 'Google Gemini (Chưa kích hoạt)',
      baseUrl: 'https://generativelanguage.googleapis.com',
      secretRef: 'GEMINI_API_KEY',
      isActive: false,
      config: { note: 'Configure GEMINI_API_KEY in backend env to enable' },
    },
  });


  // 7. Policy Document: Cong van 5512/BGDDT-GDTrH
  await prisma.policyDocument.upsert({
    where: { code: 'CV_5512_2020' },
    update: {
      docNumber: '5512/BGDĐT-GDTrH',
      title: 'Hướng dẫn xây dựng và tổ chức thực hiện kế hoạch giáo dục của nhà trường',
      issuer: 'Bộ Giáo dục và Đào tạo',
      issuedDate: '18/12/2020',
      downloadUrl: '/policies/cv-5512-bgddt-gdtrh.pdf',
      status: 'published',
    },
    create: {
      code: 'CV_5512_2020',
      docNumber: '5512/BGDĐT-GDTrH',
      title: 'Hướng dẫn xây dựng và tổ chức thực hiện kế hoạch giáo dục của nhà trường',
      issuer: 'Bộ Giáo dục và Đào tạo',
      issuedDate: '18/12/2020',
      downloadUrl: '/policies/cv-5512-bgddt-gdtrh.pdf',
      status: 'published',
      summary: [
        '1. Mục tiêu chung: Xây dựng và tổ chức thực hiện kế hoạch giáo dục của nhà trường linh hoạt, phát huy tính chủ động, sáng tạo của tổ chuyên môn và giáo viên trong thực hiện Chương trình GDPT cấp THCS và THPT.',
        '2. Kế hoạch giáo dục của nhà trường: Hiệu trưởng chủ trì xây dựng kế hoạch thời gian thực hiện chương trình (phân phối chương trình) phù hợp với điều kiện địa phương, không bắt buộc chia đều số tiết/tuần.',
        '3. Kế hoạch giáo dục của tổ chuyên môn: Gồm Kế hoạch dạy học các môn học (Phụ lục I) và Kế hoạch tổ chức các hoạt động giáo dục (Phụ lục II); đẩy mạnh sinh hoạt chuyên môn dựa trên nghiên cứu bài học.',
        '4. Kế hoạch giáo dục của giáo viên & Kế hoạch bài dạy (giáo án): Giáo viên xây dựng Kế hoạch giáo dục cá nhân (Phụ lục III) và Kế hoạch bài dạy (Phụ lục IV) với 4 hoạt động học (Khởi động, Hình thành kiến thức, Luyện tập, Vận dụng). Đánh giá bài dạy theo Phụ lục V.',
      ].join('\n\n'),
    },
  });

  // 8. Digital Competency Indicators (NLS THPT - CV 3456)
  const fs = await import('fs');
  const path = await import('path');
  const rawPath = path.join(process.cwd(), 'prisma', 'nls-thpt-raw.json');
  if (fs.existsSync(rawPath)) {
    const rawText = fs.readFileSync(rawPath, 'utf8').replace(/^\uFEFF/, '');
    const rawRows = JSON.parse(rawText);
    let lastDomain = '';
    let lastComponent = '';
    let lastDesc = '';
    let lastLevel = '';
    let lastTask = '';

    for (const row of rawRows) {
      const code = (row.A || '').trim();
      if (!code || code === 'Mã' || code.startsWith('BẢNG MÃ')) continue;

      if (row.B && row.B.trim()) lastDomain = row.B.trim();
      if (row.C && row.C.trim()) lastComponent = row.C.trim();
      if (row.D && row.D.trim()) lastDesc = row.D.trim();
      if (row.E && row.E.trim()) lastLevel = row.E.trim();
      if (row.F && row.F.trim()) lastTask = row.F.trim();
      const requirement = (row.G || '').trim();

      if (!lastDomain || !lastComponent || !requirement) continue;

      await prisma.digitalCompetencyIndicator.upsert({
        where: { code },
        update: {
          domain: lastDomain,
          component: lastComponent,
          description: lastDesc || lastComponent,
          level: lastLevel || 'THPT',
          taskNote: lastTask || null,
          requirement,
        },
        create: {
          code,
          domain: lastDomain,
          component: lastComponent,
          description: lastDesc || lastComponent,
          level: lastLevel || 'THPT',
          taskNote: lastTask || null,
          requirement,
          isActive: true,
        },
      });
    }
  }

  // 9. Cyber Safety Indicators (An toan mang)
  const cyberSafetySeed = [
    {
      code: 'ATM.4.1a',
      domain: '1. Bảo vệ thiết bị và tài khoản cá nhân',
      component: '1.1. Bảo mật mật khẩu & xác thực',
      description: 'Thiết lập mật khẩu mạnh, xác thực hai yếu tố (2FA) và bảo vệ tài khoản số.',
      level: 'Cơ bản - Nâng cao',
      requirement: 'Biết tạo mật khẩu mạnh, không dùng chung mật khẩu và bật xác thực hai lớp cho tài khoản học tập.',
    },
    {
      code: 'ATM.4.1b',
      domain: '1. Bảo vệ thiết bị và tài khoản cá nhân',
      component: '1.2. Phòng chống mã độc & lừa đảo',
      description: 'Nhận diện liên kết giả mạo (phishing), phần mềm độc hại và cảnh báo an toàn.',
      level: 'Cơ bản - Nâng cao',
      requirement: 'Phân biệt được đường link, email, tin nhắn giả mạo và không cài đặt phần mềm không rõ nguồn gốc.',
    },
    {
      code: 'ATM.4.2a',
      domain: '2. Bảo vệ dữ liệu cá nhân & quyền riêng tư',
      component: '2.1. An toàn thông tin định danh',
      description: 'Kiểm soát việc chia sẻ thông tin cá nhân, hình ảnh và dữ liệu nhạy cảm trên mạng.',
      level: 'Cơ bản - Nâng cao',
      requirement: 'Không công khai số điện thoại, địa chỉ, CCCD hoặc thông tin riêng tư của bản thân và người khác lên mạng xã hội.',
    },
    {
      code: 'ATM.4.3a',
      domain: '3. Ứng xử an toàn & phòng chống bắt nạt mạng',
      component: '3.1. Nhận diện & ứng phó rủi ro mạng',
      description: 'Nhận biết hành vi bắt nạt trực tuyến, tin giả và biết cách báo cáo, tìm kiếm hỗ trợ.',
      level: 'Cơ bản - Nâng cao',
      requirement: 'Biết chặn, lưu bằng chứng, báo cáo nội dung xấu độc hoặc hành vi bắt nạt qua mạng cho giáo viên/người lớn.',
    },
  ];

  for (const cs of cyberSafetySeed) {
    await prisma.cyberSafetyIndicator.upsert({
      where: { code: cs.code },
      update: cs,
      create: { ...cs, isActive: true },
    });
  }

  // 10. Seed default Platform Admin account (admin@ht-eduhub.edu.vn / Admin@2026)
  const bcrypt = await import('bcryptjs');
  const adminEmail = 'admin@ht-eduhub.edu.vn';
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin && adminRole && teacherRole) {
    const hash = await bcrypt.default.hash('Admin@2026', 10);
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: hash,
        status: 'active',
        profile: {
          create: {
            fullName: 'Quản trị viên HT-EduHub',
            timezone: 'Asia/Ho_Chi_Minh',
            preferredLanguage: 'vi',
          },
        },
        userRoles: {
          create: [
            { roleId: adminRole.id, scopeType: 'platform' },
            { roleId: teacherRole.id, scopeType: 'platform' },
          ],
        },
      },
    });
  }


  // 11. Seed second Platform Admin account (dung.nguyenquoc@htu.edu.vn / Htu@2026)
  const secondAdminEmail = 'dung.nguyenquoc@htu.edu.vn';
  const existingSecond = await prisma.user.findUnique({ where: { email: secondAdminEmail } });
  if (!existingSecond && adminRole && teacherRole) {
    const hash2 = await bcrypt.default.hash('Htu@2026', 10);
    await prisma.user.create({
      data: {
        email: secondAdminEmail,
        passwordHash: hash2,
        status: 'active',
        profile: {
          create: {
            fullName: 'Nguyễn Quốc Dũng (Admin)',
            timezone: 'Asia/Ho_Chi_Minh',
            preferredLanguage: 'vi',
          },
        },
        userRoles: {
          create: [
            { roleId: adminRole.id, scopeType: 'platform' },
            { roleId: teacherRole.id, scopeType: 'platform' },
          ],
        },
      },
    });
  }

  // 12. Ensure Gemini Flash model is seeded
  const geminiProvider = await prisma.aiProvider.findUnique({ where: { code: 'gemini' } });
  if (geminiProvider) {
    await prisma.aiProvider.update({
      where: { id: geminiProvider.id },
      data: {
        name: 'Google Gemini',
        isActive: true,
        config: { defaultModel: 'gemini-2.5-flash', dailyLimit: 10 },
      },
    });
    const existingModel = await prisma.aiModel.findFirst({
      where: { providerId: geminiProvider.id, code: 'gemini-2.5-flash' },
    });
    if (!existingModel) {
      await prisma.aiModel.create({
        data: {
          providerId: geminiProvider.id,
          code: 'gemini-2.5-flash',
          displayName: 'Gemini 2.5 Flash',
          capabilities: { chat: true, generate: true },
          isActive: true,
        },
      });
    }
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

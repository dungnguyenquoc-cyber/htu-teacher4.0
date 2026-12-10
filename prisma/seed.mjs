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

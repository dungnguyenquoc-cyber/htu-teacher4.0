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

  // 9. Cyber Safety Indicators (Khung noi dung giao duc An toan mang - CV 6206/BGDDT-GDPT)
  await prisma.cyberSafetyIndicator.deleteMany({
    where: { code: { in: ['ATM.4.1a', 'ATM.4.1b', 'ATM.4.2a', 'ATM.4.3a'] } },
  });

  const cyberSafetySeed = [
    {
      code: 'ATM1',
      domain: 'ATM1. Khai thác, đánh giá thông tin số và nhận diện rủi ro thông tin',
      component: 'Kiểm chứng nguồn tin & nhận diện lừa đảo',
      description: 'Tìm kiếm, đánh giá, kiểm chứng nguồn tin; nhận diện tin giả, quảng cáo trá hình, thao túng cảm xúc, link lạ, mã QR giả, tin nhắn trúng thưởng, giả danh, lừa đảo trực tuyến.',
      level: 'CV 6206/BGDĐT-GDPT',
      requirement: 'Tìm kiếm, đánh giá, kiểm chứng nguồn tin; nhận diện tin giả, quảng cáo trá hình, thao túng cảm xúc, link lạ, mã QR giả, tin nhắn trúng thưởng, giả danh, lừa đảo trực tuyến.',
    },
    {
      code: 'ATM2',
      domain: 'ATM2. Giao tiếp, hợp tác, ứng xử và công dân số',
      component: 'Ứng xử văn minh & phòng tránh rủi ro giao tiếp',
      description: 'Giao tiếp, hợp tác văn minh trên môi trường số; nhận diện tin giả, thao túng cảm xúc, giả danh, lừa đảo trực tuyến và thực hành công dân số có trách nhiệm.',
      level: 'CV 6206/BGDĐT-GDPT',
      requirement: 'Giao tiếp, hợp tác văn minh, an toàn trên môi trường số; nhận diện thao túng cảm xúc, giả danh và hành vi lừa đảo khi tương tác trực tuyến.',
    },
    {
      code: 'ATM3',
      domain: 'ATM3. Quản lý danh tính số, dữ liệu cá nhân và quyền riêng tư',
      component: 'Bảo vệ dữ liệu cá nhân & quyền riêng tư',
      description: 'Nhận biết dữ liệu cá nhân, dữ liệu nhạy cảm; quản lý hồ sơ, hình ảnh, dấu vết số; xin phép trước khi chia sẻ hình ảnh, thông tin của người khác; kiểm soát quyền truy cập ứng dụng.',
      level: 'CV 6206/BGDĐT-GDPT',
      requirement: 'Nhận biết dữ liệu cá nhân, dữ liệu nhạy cảm; quản lý hồ sơ, hình ảnh, dấu vết số; xin phép trước khi chia sẻ thông tin người khác; kiểm soát quyền truy cập ứng dụng.',
    },
    {
      code: 'ATM4',
      domain: 'ATM4. An toàn thiết bị, tài khoản và ứng phó sự cố',
      component: 'Bảo mật tài khoản & xử lý sự cố mạng',
      description: 'Mật khẩu mạnh, xác thực nhiều lớp, cập nhật phần mềm, nhận diện mã độc, bảo vệ thiết bị dùng chung; lưu bằng chứng, chặn, báo cáo, tìm kiếm hỗ trợ khi bị lừa đảo, chiếm tài khoản, quấy rối, phát tán thông tin.',
      level: 'CV 6206/BGDĐT-GDPT',
      requirement: 'Thiết lập mật khẩu mạnh, xác thực nhiều lớp, cập nhật phần mềm, nhận diện mã độc, bảo vệ thiết bị dùng chung; lưu bằng chứng, chặn, báo cáo và tìm hỗ trợ khi gặp sự cố.',
    },
    {
      code: 'ATM5',
      domain: 'ATM5. Sức khỏe số, an sinh số và cân bằng đời sống số',
      component: 'Sức khỏe thể chất, tinh thần & thói quen số',
      description: 'Quản lý thời gian sử dụng thiết bị, giấc ngủ, thị lực, tư thế, vận động, cảm xúc, áp lực mạng xã hội, lệ thuộc trò chơi trực tuyến, mạng xã hội và hình thành thói quen số lành mạnh.',
      level: 'CV 6206/BGDĐT-GDPT',
      requirement: 'Quản lý thời gian sử dụng thiết bị, bảo vệ giấc ngủ, thị lực, tư thế, cảm xúc; phòng tránh lệ thuộc mạng xã hội/trò chơi trực tuyến và xây dựng thói quen số lành mạnh.',
    },
    {
      code: 'ATM6',
      domain: 'ATM6. Sáng tạo nội dung số, bản quyền và trách nhiệm số',
      component: 'Tôn trọng bản quyền & trách nhiệm pháp lý',
      description: 'Không sao chép, không phát tán nội dung vi phạm pháp luật hoặc gây tổn hại đến bản thân và người khác.',
      level: 'CV 6206/BGDĐT-GDPT',
      requirement: 'Không sao chép trái phép, không phát tán nội dung vi phạm pháp luật hoặc gây tổn hại đến bản thân và người khác khi sáng tạo, chia sẻ nội dung số.',
    },
    {
      code: 'ATM7',
      domain: 'ATM7. Sử dụng AI an toàn khi học tập và sinh hoạt',
      component: 'Đạo đức, kiểm chứng & bảo mật khi dùng AI',
      description: 'Hiểu được AI có thể sai, thiên lệch hoặc tạo nội dung giả mạo; không cung cấp dữ liệu cá nhân/dữ liệu học sinh vào công cụ AI khi chưa được phép; sử dụng AI minh bạch, trung thực, có đạo đức, có kiểm chứng, không phụ thuộc và không dùng AI để gian lận hoặc gây hại.',
      level: 'CV 6206/BGDĐT-GDPT',
      requirement: 'Nhận biết AI có thể sai/thiên lệch; không đưa dữ liệu cá nhân/học sinh vào AI khi chưa được phép; sử dụng AI minh bạch, có kiểm chứng, có đạo đức và không gian lận.',
    },
    {
      code: 'ATM8',
      domain: 'ATM8. Tìm kiếm hỗ trợ, phục hồi và đóng góp cộng đồng số',
      component: 'Hỗ trợ cộng đồng & môi trường số nhân văn',
      description: 'Biết cung cấp thông tin với người tin cậy, giáo viên, cán bộ tư vấn, tổng đài hoặc cơ quan chức năng; biết hỗ trợ bạn bè đúng cách; góp phần xây dựng môi trường số tích cực, nhân văn trong lớp học và nhà trường, gia đình và xã hội.',
      level: 'CV 6206/BGDĐT-GDPT',
      requirement: 'Biết liên hệ người tin cậy, giáo viên, tổng đài/cơ quan chức năng khi cần hỗ trợ; hỗ trợ bạn bè đúng cách và góp phần xây dựng môi trường số tích cực, nhân văn.',
    },
  ];

  for (const cs of cyberSafetySeed) {
    await prisma.cyberSafetyIndicator.upsert({
      where: { code: cs.code },
      update: cs,
      create: { ...cs, isActive: true },
    });
  }

  // 9b. Policy CV 6206 (An toan mang)
  await prisma.policyDocument.upsert({
    where: { code: 'CV_6206_2026' },
    update: {
      docNumber: '6206/BGDĐT-GDPT',
      title: 'Khung nội dung giáo dục An toàn mạng toàn diện (ATM1–ATM8)',
      issuer: 'Bộ Giáo dục và Đào tạo',
      issuedDate: '14/09/2026',
      downloadUrl: '/policies/khung-chi-so-atm-2026.pdf',
      status: 'published',
    },
    create: {
      code: 'CV_6206_2026',
      docNumber: '6206/BGDĐT-GDPT',
      title: 'Khung nội dung giáo dục An toàn mạng toàn diện (ATM1–ATM8)',
      issuer: 'Bộ Giáo dục và Đào tạo',
      issuedDate: '14/09/2026',
      downloadUrl: '/policies/khung-chi-so-atm-2026.pdf',
      status: 'published',
      summary: 'Khung nội dung giáo dục An toàn mạng toàn diện gồm 8 nhóm chỉ số cốt lõi (ATM1 đến ATM8): từ khai thác/đánh giá thông tin, giao tiếp ứng xử, bảo vệ dữ liệu cá nhân, an toàn thiết bị/tài khoản, sức khỏe số, bản quyền, sử dụng AI an toàn đến tìm kiếm hỗ trợ và đóng góp cộng đồng số.',
    },
  });

  // 9c. Sample TC (THCS L6-L9) NLS Indicators from CV 3456
  const tcNlsSeed = [
    { code: '1.1.TC1a', domain: '1. Khai thác dữ liệu và thông tin', component: '1.1. Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số', description: 'Xác định nhu cầu thông tin và tìm kiếm cơ bản.', level: 'L6-L7 (TC1)', requirement: 'a. Giải thích được nhu cầu thông tin.' },
    { code: '1.1.TC1b', domain: '1. Khai thác dữ liệu và thông tin', component: '1.1. Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số', description: 'Thực hiện tìm kiếm dữ liệu theo quy trình.', level: 'L6-L7 (TC1)', requirement: 'b. Thực hiện được rõ ràng và theo quy trình các tìm kiếm để tìm dữ liệu, thông tin và nội dung trong môi trường số.' },
    { code: '1.1.TC2a', domain: '1. Khai thác dữ liệu và thông tin', component: '1.1. Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số', description: 'Minh họa nhu cầu thông tin.', level: 'L8-L9 (TC2)', requirement: 'a. Minh họa được nhu cầu thông tin.' },
    { code: '1.2.TC1a', domain: '1. Khai thác dữ liệu và thông tin', component: '1.2. Đánh giá dữ liệu, thông tin và nội dung số', description: 'Đánh giá độ tin cậy nguồn tin.', level: 'L6-L7 (TC1)', requirement: 'a. Thực hiện phân tích, so sánh, đánh giá được độ tin cậy và độ chính xác của các nguồn dữ liệu, thông tin và nội dung số.' },
    { code: '2.1.TC1a', domain: '2. Giao tiếp và Hợp tác', component: '2.1. Tương tác thông qua công nghệ số', description: 'Tương tác qua công nghệ số.', level: 'L6-L7 (TC1)', requirement: 'a. Thực hiện được các tương tác được xác định rõ ràng và thường xuyên với các công nghệ số.' },
    { code: '2.4.TC1a', domain: '2. Giao tiếp và Hợp tác', component: '2.4. Hợp tác thông qua công nghệ số', description: 'Hợp tác qua công cụ số.', level: 'L6-L7 (TC1)', requirement: 'a. Lựa chọn được các công cụ và công nghệ số được xác định rõ ràng cho các quá trình hợp tác.' },
    { code: '3.1.TC1a', domain: '3. Sáng tạo nội dung số', component: '3.1 Phát triển nội dung số', description: 'Tạo và chỉnh sửa nội dung số.', level: 'L6-L7 (TC1)', requirement: 'a. Chỉ ra được cách tạo và chỉnh sửa nội dung bằng những định dạng phổ biến.' },
    { code: '4.1.TC1a', domain: '4. An toàn', component: '4.1. Bảo vệ thiết bị', description: 'Bảo vệ thiết bị và nội dung số.', level: 'L6-L7 (TC1)', requirement: 'a. Chỉ ra được những cách thức cơ bản để bảo vệ thiết bị và nội dung số.' },
    { code: '4.2.TC1a', domain: '4. An toàn', component: '4.2 Bảo vệ dữ liệu cá nhân và quyền riêng tư', description: 'Bảo vệ dữ liệu cá nhân.', level: 'L6-L7 (TC1)', requirement: 'a. Giải thích được các cách thức cơ bản để bảo vệ dữ liệu cá nhân và quyền riêng tư trong môi trường số.' },
    { code: '5.1.TC1a', domain: '5. Giải quyết vấn đề', component: '5.1. Giải quyết các vấn đề kỹ thuật', description: 'Xử lý sự cố kỹ thuật cơ bản.', level: 'L6-L7 (TC1)', requirement: 'a. Chỉ ra được các vấn đề kỹ thuật thông thường khi vận hành thiết bị và sử dụng môi trường số.' },
    { code: '6.1.TC1a', domain: '6. Ứng dụng trí tuệ nhân tạo', component: '6.1 Hiểu biết về trí tuệ nhân tạo', description: 'Nguyên tắc hoạt động cơ bản của AI.', level: 'L6-L7 (TC1)', requirement: 'a. Giải thích được nguyên tắc hoạt động cơ bản của AI.' },
    { code: '6.2.TC1c', domain: '6. Ứng dụng trí tuệ nhân tạo', component: '6.2 Sử dụng trí tuệ nhân tạo', description: 'Đạo đức và bảo mật khi dùng AI.', level: 'L6-L7 (TC1)', requirement: 'c. Xem xét các khía cạnh đạo đức khi sử dụng AI, bảo đảm không vi phạm quyền riêng tư và bảo mật dữ liệu.' },
  ];

  for (const tc of tcNlsSeed) {
    await prisma.digitalCompetencyIndicator.upsert({
      where: { code: tc.code },
      update: tc,
      create: { ...tc, isActive: true },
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

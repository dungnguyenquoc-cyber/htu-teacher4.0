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


  // 13. Enrich PolicyDocument summaryJson, workGroups, badgeColor & seed PromptSample
  const cv5512SummaryJson = {
    keyPoints: [
      '**Kế hoạch giáo dục cá nhân (Phụ lục III):** Giáo viên xây dựng phân phối chương trình cả năm theo môn/khối được phân công.',
      '**Kế hoạch bài dạy (Phụ lục IV):** Soạn giáo án theo 4 hoạt động học (Khởi động, Hình thành kiến thức, Luyện tập, Vận dụng).',
      '**Linh hoạt số tiết/tuần:** Không bắt buộc chia đều số tiết mỗi tuần; có thể bố trí theo mạch kiến thức hoặc học kỳ.',
      '**Sử dụng điện thoại trong lớp:** Chỉ dùng làm thiết bị hỗ trợ học tập theo giới hạn thời gian và điều hành của giáo viên.',
    ],
    checklist: [
      { id: 'c5512-1', text: 'Rà soát phân phối chương trình tổ chuyên môn (Phụ lục I) trước khi lập kế hoạch cá nhân.' },
      { id: 'c5512-2', text: 'Lập Kế hoạch giáo dục của giáo viên theo đúng khung Phụ lục III.' },
      { id: 'c5512-3', text: 'Thiết kế Kế hoạch bài dạy (Phụ lục IV) đủ 4 hoạt động học, rõ mục tiêu – nội dung – sản phẩm – tổ chức.' },
      { id: 'c5512-4', text: 'Tích hợp mã chỉ báo Năng lực số / An toàn mạng vào mục tiêu bài dạy khi phù hợp.' },
    ],
    faqs: [
      { question: 'Giáo viên có bắt buộc chia đều số tiết mỗi tuần không?', answer: 'Không bắt buộc. Nhà trường và tổ chuyên môn có thể bố trí linh hoạt miễn đảm bảo tổng số tiết/năm học theo chương trình.' },
      { question: 'Giáo án theo Công văn 5512 gồm mấy hoạt động chính?', answer: 'Gồm 4 hoạt động học: (1) Mở đầu/Khởi động, (2) Hình thành kiến thức mới, (3) Luyện tập, (4) Vận dụng.' },
      { question: 'Mỗi hoạt động trong Phụ lục IV cần trình bày những mục nào?', answer: 'Mỗi hoạt động cần thể hiện rõ 4 ý: a) Mục tiêu, b) Nội dung, c) Sản phẩm, d) Tổ chức thực hiện.' },
      { question: 'Có bắt buộc sinh hoạt chuyên môn đánh giá giờ dạy hàng tuần không?', answer: 'Sinh hoạt chuyên môn dựa trên nghiên cứu bài học tập trung phân tích hoạt động học của học sinh, không đánh giá/xếp loại bài dạy trong sinh hoạt chuyên môn thường xuyên.' },
      { question: 'Học sinh có được dùng điện thoại di động trong tiết học không?', answer: 'Chỉ được dùng khi giáo viên cho phép như thiết bị hỗ trợ học tập trong nội dung cụ thể và không bắt buộc mọi học sinh phải có điện thoại.' },
    ],
  };

  await prisma.policyDocument.updateMany({
    where: { code: 'CV_5512_2020' },
    data: {
      workGroups: ['Soạn giáo án'],
      badgeColor: 'blue',
      summaryJson: cv5512SummaryJson,
    },
  });

  const cv6206SummaryJson = {
    keyPoints: [
      '**8 nhóm nội dung An toàn mạng (ATM1–ATM8):** Bao quát từ kiểm chứng thông tin, bảo vệ dữ liệu cá nhân đến sử dụng AI an toàn.',
      '**Bảo vệ dữ liệu học sinh (ATM3 & ATM7):** Tuyệt đối không đưa thông tin định danh học sinh vào công cụ AI khi chưa được phép.',
      '**Ứng phó sự cố trực tuyến (ATM4 & ATM8):** Hướng dẫn học sinh lưu bằng chứng, chặn, báo cáo và tìm hỗ trợ từ giáo viên/tổng đài.',
      '**Cân bằng đời sống số (ATM5):** Giáo dục thói quen quản lý thời gian màn hình, giấc ngủ, thị lực và cảm xúc.',
    ],
    checklist: [
      { id: 'c6206-1', text: 'Lồng ghép tối thiểu 1–2 nhóm ATM phù hợp vào bài dạy hoặc tiết sinh hoạt lớp.' },
      { id: 'c6206-2', text: 'Hướng dẫn học sinh quy tắc không chia sẻ thông tin cá nhân/ảnh người khác khi chưa xin phép (ATM3).' },
      { id: 'c6206-3', text: 'Phổ biến kênh liên hệ hỗ trợ khi học sinh gặp bắt nạt mạng hoặc lừa đảo trực tuyến (ATM8).' },
    ],
    faqs: [
      { question: 'Khung giáo dục An toàn mạng theo CV 6206 gồm mấy nhóm?', answer: 'Gồm 8 nhóm từ ATM1 đến ATM8, áp dụng toàn diện trong học tập và sinh hoạt số.' },
      { question: 'Nhóm ATM7 quy định gì về việc sử dụng AI?', answer: 'Hiểu AI có thể sai hoặc thiên lệch, không nhập dữ liệu cá nhân/học sinh vào AI khi chưa được phép, dùng AI minh bạch và có kiểm chứng.' },
      { question: 'Khi học sinh bị quấy rối hoặc chiếm tài khoản cần làm gì theo ATM4?', answer: 'Hướng dẫn học sinh lưu bằng chứng, chặn tài khoản vi phạm, báo cáo trên nền tảng và thông báo ngay cho giáo viên/phụ huynh hoặc cơ quan chức năng.' },
      { question: 'Giáo viên chủ nhiệm có thể tích hợp ATM vào hoạt động nào?', answer: 'Có thể tích hợp vào tiết Sinh hoạt lớp, Hoạt động trải nghiệm – hướng nghiệp hoặc chuyên đề ngoại khóa.' },
      { question: 'Có thể chọn mã ATM trực tiếp khi soạn kế hoạch bài dạy trên HT-EduHub không?', answer: 'Có. Trong Trợ lý Soạn thảo Kế hoạch dạy học, giáo viên chọn thẻ An toàn mạng để tick chọn ATM1–ATM8 vào bài dạy.' },
    ],
  };

  await prisma.policyDocument.updateMany({
    where: { code: 'CV_6206_2026' },
    data: {
      workGroups: ['Chủ nhiệm', 'Chuyển đổi số'],
      badgeColor: 'emerald',
      summaryJson: cv6206SummaryJson,
    },
  });

  const promptCount = await prisma.promptSample.count();
  if (promptCount === 0) {
    await prisma.promptSample.createMany({
      data: [
        {
          title: 'Thiết kế chuỗi 4 hoạt động dạy học theo CV 5512',
          category: 'Soạn giáo án 5512',
          shortDesc: 'Tạo khung giáo án Phụ lục IV đầy đủ mục tiêu, nội dung, sản phẩm và tổ chức thực hiện.',
          promptContent: 'Đóng vai giáo viên giỏi môn [Tên môn], hãy thiết kế kế hoạch bài dạy (Phụ lục IV - Công văn 5512) cho bài "[Tên bài]" lớp [Khối lớp] trong [Số tiết] tiết. Trình bày rõ mục tiêu (Kiến thức, Năng lực, Phẩm chất) và 4 hoạt động: Khởi động, Hình thành kiến thức, Luyện tập, Vận dụng.',
          exampleOutput: 'I. MỤC TIÊU (Kiến thức, Năng lực, Phẩm chất) -> II. THIẾT BỊ -> III. TIẾN TRÌNH DẠY HỌC (4 hoạt động rõ Mục tiêu/Nội dung/Sản phẩm/Tổ chức).',
          sortOrder: 1,
          isActive: true,
        },
        {
          title: 'Tích hợp Năng lực số (CV 3456) & An toàn mạng vào bài học',
          category: 'Soạn giáo án 5512',
          shortDesc: 'Gợi ý hoạt động học tập gắn với mã chỉ báo NLS và An toàn mạng.',
          promptContent: 'Hãy gợi ý 2 hoạt động học tập cụ thể trong bài "[Tên bài]" môn [Tên môn] lớp [Khối lớp] có tích hợp mã chỉ báo Năng lực số [Mã NLS] và nội dung An toàn mạng [Mã ATM], đảm bảo học sinh được thực hành an toàn.',
          sortOrder: 2,
          isActive: true,
        },
        {
          title: 'Tạo câu hỏi trắc nghiệm 4 mức độ nhận thức',
          category: 'Tạo câu hỏi & Đề',
          shortDesc: 'Sinh bộ câu hỏi trắc nghiệm phân bổ Biết – Hiểu – Vận dụng – Vận dụng cao.',
          promptContent: 'Hãy soạn 8 câu hỏi trắc nghiệm khách quan (4 lựa chọn A, B, C, D) về chủ đề "[Chủ đề]" lớp [Khối lớp], phân bổ theo 4 mức độ: 3 câu Biết, 2 câu Hiểu, 2 câu Vận dụng, 1 câu Vận dụng cao. Kèm đáp án đúng và giải thích ngắn gọn.',
          sortOrder: 3,
          isActive: true,
        },
        {
          title: 'Tạo trò chơi khởi động 5 phút không cần nhiều thiết bị',
          category: 'Hoạt động khởi động',
          shortDesc: 'Ý tưởng khởi động nhanh tạo hứng thú đầu tiết học.',
          promptContent: 'Hãy đề xuất 3 ý tưởng trò chơi khởi động ngắn (tối đa 5 phút) để dẫn dắt vào bài "[Tên bài]" cho học sinh lớp [Khối lớp]. Yêu cầu dễ tổ chức trong lớp học phổ thông và kết nối trực tiếp vào kiến thức mới.',
          sortOrder: 4,
          isActive: true,
        },
        {
          title: 'Viết nhận xét học bạ/bài làm mang tính khích lệ',
          category: 'Nhận xét & Phản hồi',
          shortDesc: 'Mẫu nhận xét sư phạm ghi nhận điểm mạnh và gợi ý cải thiện.',
          promptContent: 'Hãy viết 5 mẫu nhận xét tích cực, mang tính xây dựng cho học sinh có kết quả học tập ở mức [Khá / Đạt / Cần cố gắng] ở môn [Tên môn]. Giọng văn sư phạm, ghi nhận điểm mạnh cụ thể và gợi ý 1 hành động cải thiện rõ ràng.',
          sortOrder: 5,
          isActive: true,
        },
        {
          title: 'Tóm tắt nhanh văn bản chỉ đạo / thông tư',
          category: 'Tóm tắt văn bản',
          shortDesc: 'Rút gọn công văn thành 5 ý cốt lõi dễ áp dụng cho giáo viên.',
          promptContent: 'Hãy tóm tắt văn bản sau thành 5 ý cốt lõi dành cho giáo viên bộ môn, nêu rõ: (1) Đối tượng áp dụng, (2) Điểm mới quan trọng nhất, (3) Việc giáo viên cần thực hiện ngay, (4) Các mốc thời gian cần lưu ý.',
          sortOrder: 6,
          isActive: true,
        },
      ],
    });
  }


  // 14. Seed MaterialTypes (8) & ContentTools (10) & System Prompt for Design Package
  const materialTypesData = [
    {
      code: 'slide',
      name: 'Slide bài giảng',
      description: 'Dàn ý cấu trúc từng slide, ý chính và gợi ý trực quan hóa bài giảng.',
      icon: 'presentation',
      educationLevels: ['Mầm non', 'Tiểu học', 'THCS', 'THPT'],
      aiGuidance: 'Chia khung kịch bản theo từng slide (tối đa 6-8 slide), mỗi slide 1 dòng ý chính và 1 gợi ý hình ảnh/tương tác.',
      sortOrder: 1,
    },
    {
      code: 'short_video',
      name: 'Video bài giảng ngắn',
      description: 'Kịch bản phân cảnh video 3-5 phút súc tích, dễ quay hoặc dựng bằng AI.',
      icon: 'video',
      educationLevels: ['Mầm non', 'Tiểu học', 'THCS', 'THPT'],
      aiGuidance: 'Chia khung kịch bản thành 4-6 cảnh (Cảnh 1..6), mỗi cảnh 1 dòng mô tả hình ảnh và lời dẫn ngắn.',
      sortOrder: 2,
    },
    {
      code: 'infographic',
      name: 'Infographic / Sơ đồ tư duy',
      description: 'Bố cục tóm tắt kiến thức trực quan dạng sơ đồ nhánh hoặc thẻ thông tin.',
      icon: 'chart',
      educationLevels: ['Tiểu học', 'THCS', 'THPT'],
      aiGuidance: 'Liệt kê 4-6 khối/nhánh thông tin chính của Infographic, mỗi khối 1 tiêu đề và 2-3 từ khóa cốt lõi.',
      sortOrder: 3,
    },
    {
      code: 'learning_game',
      name: 'Trò chơi học tập',
      description: 'Kịch bản trò chơi tương tác (luật chơi, vòng chơi, 3-5 câu hỏi ví dụ).',
      icon: 'gamepad',
      educationLevels: ['Mầm non', 'Tiểu học', 'THCS', 'THPT'],
      aiGuidance: 'Chỉ nêu luật chơi ngắn gọn, cách tính điểm/khích lệ và 3-5 câu hỏi/thử thách ví dụ.',
      sortOrder: 4,
    },
    {
      code: 'digital_worksheet',
      name: 'Phiếu học tập số',
      description: 'Cấu trúc phiếu nhiệm vụ học tập trực tuyến cho cá nhân hoặc nhóm.',
      icon: 'clipboard',
      educationLevels: ['Tiểu học', 'THCS', 'THPT'],
      aiGuidance: 'Liệt kê 3-4 nhiệm vụ học tập theo thứ tự từ dễ đến vận dụng, nêu rõ yêu cầu sản phẩm của học sinh.',
      sortOrder: 5,
    },
    {
      code: 'interactive_ebook',
      name: 'Sách điện tử tương tác',
      description: 'Khung cấu trúc sách lật trang số kết hợp hình ảnh, câu hỏi gợi mở.',
      icon: 'book',
      educationLevels: ['Mầm non', 'Tiểu học', 'THCS', 'THPT'],
      aiGuidance: 'Chia cấu trúc theo 4-6 trang/mục sách lật, mỗi trang nêu nội dung chính và điểm tương tác.',
      sortOrder: 6,
    },
    {
      code: 'classroom_interaction',
      name: 'Hoạt động tương tác trên lớp (Padlet, Mentimeter)',
      description: 'Kịch bản thảo luận, bình chọn nhanh hoặc bảng dán ý kiến trực tiếp.',
      icon: 'users',
      educationLevels: ['Tiểu học', 'THCS', 'THPT'],
      aiGuidance: 'Nêu 2-3 câu hỏi kích thích thảo luận/bình chọn và cách giáo viên tổng hợp nhanh trên lớp.',
      sortOrder: 7,
    },
    {
      code: 'illustration_story',
      name: 'Tranh minh họa / Truyện tranh',
      description: 'Kịch bản tranh truyện ngắn, trực quan sinh động (phù hợp Mầm non, Tiểu học).',
      icon: 'image',
      educationLevels: ['Mầm non', 'Tiểu học'],
      aiGuidance: 'Chia thành 4-6 khung tranh, mỗi khung mô tả ngắn nhân vật, bối cảnh và 1 câu thoại/lời dẫn dễ hiểu.',
      sortOrder: 8,
    },
  ];

  const mtMap = new Map();
  for (const mt of materialTypesData) {
    const savedMt = await prisma.materialType.upsert({
      where: { code: mt.code },
      update: {
        name: mt.name,
        description: mt.description,
        icon: mt.icon,
        educationLevels: mt.educationLevels,
        aiGuidance: mt.aiGuidance,
        sortOrder: mt.sortOrder,
      },
      create: { ...mt, isActive: true },
    });
    mtMap.set(mt.code, savedMt.id);
  }

  const toolsCount = await prisma.contentTool.count();
  if (toolsCount === 0) {
    const pickIds = (...codes) => codes.map((c) => mtMap.get(c)).filter(Boolean);
    await prisma.contentTool.createMany({
      data: [
        {
          name: 'Canva',
          category: 'Thiết kế học liệu',
          description: 'Thiết kế slide bài giảng, infographic, poster và phiếu học tập trực quan.',
          url: 'https://www.canva.com',
          badgeColor: 'blue',
          educationLevels: ['Mầm non', 'Tiểu học', 'THCS', 'THPT'],
          materialTypeIds: pickIds('slide', 'infographic', 'digital_worksheet', 'illustration_story'),
          sortOrder: 1,
          isActive: true,
        },
        {
          name: 'ChatGPT',
          category: 'Trợ lý AI',
          description: 'Hỗ trợ lên ý tưởng bài dạy, viết kịch bản và tóm tắt tài liệu.',
          url: 'https://chatgpt.com',
          badgeColor: 'emerald',
          educationLevels: ['Mầm non', 'Tiểu học', 'THCS', 'THPT'],
          materialTypeIds: pickIds('slide', 'short_video', 'learning_game', 'digital_worksheet', 'illustration_story'),
          sortOrder: 2,
          isActive: true,
        },
        {
          name: 'Claude AI',
          category: 'Trợ lý AI',
          description: 'Phân tích văn bản chuyên sâu, biên soạn kịch bản và gợi ý hoạt động sư phạm.',
          url: 'https://claude.ai',
          badgeColor: 'amber',
          educationLevels: ['Tiểu học', 'THCS', 'THPT'],
          materialTypeIds: pickIds('slide', 'short_video', 'digital_worksheet', 'interactive_ebook'),
          sortOrder: 3,
          isActive: true,
        },
        {
          name: 'Google Gemini',
          category: 'Trợ lý AI',
          description: 'Trợ lý AI đa phương tiện kết nối mượt với Google Docs, Slides và Drive.',
          url: 'https://gemini.google.com',
          badgeColor: 'blue',
          educationLevels: ['Mầm non', 'Tiểu học', 'THCS', 'THPT'],
          materialTypeIds: pickIds('slide', 'infographic', 'learning_game', 'illustration_story'),
          sortOrder: 4,
          isActive: true,
        },
        {
          name: 'Heyzine Flipbooks',
          category: 'Sách điện tử tương tác',
          description: 'Chuyển đổi file PDF thành sách lật trang số sinh động có thể nhúng vào bài giảng.',
          url: 'https://heyzine.com',
          badgeColor: 'purple',
          educationLevels: ['Mầm non', 'Tiểu học', 'THCS', 'THPT'],
          materialTypeIds: pickIds('interactive_ebook', 'illustration_story'),
          sortOrder: 5,
          isActive: true,
        },
        {
          name: 'Dạy học số (Lophoc.net)',
          category: 'Dạy học số',
          description: 'Nền tảng hỗ trợ dạy học số, chia sẻ học liệu và tương tác học tập trực tuyến.',
          url: 'https://lophoc.net',
          badgeColor: 'emerald',
          educationLevels: ['Tiểu học', 'THCS', 'THPT'],
          materialTypeIds: pickIds('digital_worksheet', 'classroom_interaction', 'learning_game'),
          sortOrder: 6,
          isActive: true,
        },
        {
          name: 'Mô phỏng PhET',
          category: 'Mô phỏng thí nghiệm',
          description: 'Kho thí nghiệm mô phỏng tương tác miễn phí cho Toán, Lý, Hóa, Sinh (tiếng Việt).',
          url: 'https://phet.colorado.edu/vi/',
          badgeColor: 'amber',
          educationLevels: ['Tiểu học', 'THCS', 'THPT'],
          materialTypeIds: pickIds('digital_worksheet', 'classroom_interaction', 'short_video'),
          sortOrder: 7,
          isActive: true,
        },
        {
          name: 'Gamma App',
          category: 'Slide AI',
          description: 'Tạo bài thuyết trình và trang nội dung bài giảng hiện đại chỉ từ dàn ý.',
          url: 'https://gamma.app',
          badgeColor: 'purple',
          educationLevels: ['Tiểu học', 'THCS', 'THPT'],
          materialTypeIds: pickIds('slide', 'infographic'),
          sortOrder: 8,
          isActive: true,
        },
        {
          name: 'Quizizz',
          category: 'Trắc nghiệm tương tác',
          description: 'Tạo bộ câu hỏi trò chơi gamification giúp học sinh ôn tập hứng thú.',
          url: 'https://quizizz.com',
          badgeColor: 'rose',
          educationLevels: ['Tiểu học', 'THCS', 'THPT'],
          materialTypeIds: pickIds('learning_game', 'classroom_interaction'),
          sortOrder: 9,
          isActive: true,
        },
        {
          name: 'Kahoot!',
          category: 'Trắc nghiệm trực tiếp',
          description: 'Tổ chức trò chơi đố vui tương tác theo thời gian thực ngay tại lớp học.',
          url: 'https://kahoot.com',
          badgeColor: 'rose',
          educationLevels: ['Mầm non', 'Tiểu học', 'THCS', 'THPT'],
          materialTypeIds: pickIds('learning_game', 'classroom_interaction'),
          sortOrder: 10,
          isActive: true,
        },
      ],
    });
  }

  const existingSystemDesignPrompt = await prisma.promptSample.findFirst({
    where: { title: 'SYSTEM_DESIGN_PACKAGE' },
  });
  if (!existingSystemDesignPrompt) {
    await prisma.promptSample.create({
      data: {
        title: 'SYSTEM_DESIGN_PACKAGE',
        category: 'Hệ thống - Gói thiết kế học liệu',
        shortDesc: 'Prompt hệ thống điều khiển AI sinh Gói thiết kế học liệu số (chỉ định hướng, không sinh sản phẩm đầy đủ).',
        promptContent:
          'Bạn là chuyên gia thiết kế học liệu số sư phạm. Chỉ trả về DUY NHẤT một JSON object hợp lệ (không markdown) đóng vai trò BẢN ĐỊNH HƯỚNG THIẾT KẾ (tuyệt đối không viết nội dung đầy đủ của slide, video hay bài giảng). Cấu trúc JSON: { "ideaAndGoals": ["3-5 ý ngắn"], "outline": ["khung cấu trúc ngắn gọn từng phần/slide/cảnh/luật chơi"], "externalPrompts": [{ "tool": "Canva/ChatGPT/...", "title": "...", "prompt": "..." }], "recommendedTools": [{ "name": "...", "steps": ["bước 1", "bước 2"] }], "digitalCompetencies": ["mã & tên năng lực số theo TT 02/2025, CV 3456"], "safetyNotes": ["lưu ý an toàn số, bản quyền, lứa tuổi"] }.',
        sortOrder: 999,
        isActive: false,
      },
    });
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

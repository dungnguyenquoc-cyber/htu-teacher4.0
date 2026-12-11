import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
} from 'docx';

export async function buildPlanDocxBuffer(params: {
  title: string;
  templateCode: string;
  content: Record<string, unknown>;
  teacherName: string;
}): Promise<Buffer> {
  const { title, templateCode, content, teacherName } = params;

  const children: (Paragraph | Table)[] = [];

  if (templateCode === 'PL3_GV') {
    children.push(
      new Paragraph({
        text: 'PHỤ LỤC III: KẾ HOẠCH GIÁO DỤC CỦA GIÁO VIÊN',
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({
        text: title,
        heading: HeadingLevel.HEADING_2,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({ text: '' }),
      new Paragraph({
        children: [
          new TextRun({ text: 'Trường: ', bold: true }),
          new TextRun(String(content.schoolName || '...')),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({ text: 'Tổ chuyên môn: ', bold: true }),
          new TextRun(String(content.department || '...')),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({ text: 'Giáo viên: ', bold: true }),
          new TextRun(String(content.teacherName || teacherName)),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({ text: 'Môn học: ', bold: true }),
          new TextRun(String(content.subject || '...')),
          new TextRun({ text: '   |   Khối lớp: ', bold: true }),
          new TextRun(String(content.grade || '...')),
          new TextRun({ text: '   |   Năm học: ', bold: true }),
          new TextRun(String(content.schoolYear || '...')),
        ],
      }),
      new Paragraph({ text: '' })
    );

    const items = Array.isArray(content.items) ? content.items : [];
    const rows: TableRow[] = [
      new TableRow({
        children: ['STT', 'Bài học / Chủ đề', 'Số tiết', 'Thời điểm (Tuần)', 'Thiết bị dạy học'].map(
          (header) =>
            new TableCell({
              width: { size: 20, type: WidthType.PERCENTAGE },
              children: [new Paragraph({ children: [new TextRun({ text: header, bold: true })] })],
            })
        ),
      }),
    ];

    items.forEach((raw: unknown, idx: number) => {
      const item = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      rows.push(
        new TableRow({
          children: [
            String(idx + 1),
            String(item.lessonTitle || ''),
            String(item.periods || ''),
            String(item.week || ''),
            String(item.equipment || ''),
          ].map(
            (val) =>
              new TableCell({
                children: [new Paragraph(val)],
              })
          ),
        })
      );
    });

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 1 },
          bottom: { style: BorderStyle.SINGLE, size: 1 },
          left: { style: BorderStyle.SINGLE, size: 1 },
          right: { style: BorderStyle.SINGLE, size: 1 },
          insideHorizontal: { style: BorderStyle.SINGLE, size: 1 },
          insideVertical: { style: BorderStyle.SINGLE, size: 1 },
        },
        rows,
      })
    );
  } else {
    // PL4_KHBD
    const objectives = (
      content.objectives && typeof content.objectives === 'object' ? content.objectives : {}
    ) as Record<string, unknown>;

    children.push(
      new Paragraph({
        text: 'PHỤ LỤC IV: KẾ HOẠCH BÀI DẠY (GIÁO ÁN)',
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({
        text: String(content.lessonTitle || title),
        heading: HeadingLevel.HEADING_2,
        alignment: AlignmentType.CENTER,
      }),
      new Paragraph({
        children: [
          new TextRun({ text: 'Môn học: ', bold: true }),
          new TextRun(String(content.subject || '...')),
          new TextRun({ text: '   |   Lớp: ', bold: true }),
          new TextRun(String(content.grade || '...')),
          new TextRun({ text: '   |   Thời lượng: ', bold: true }),
          new TextRun(`${content.durationPeriods ?? 1} tiết`),
        ],
      }),
      new Paragraph({ text: '' }),
      new Paragraph({ text: 'I. MỤC TIÊU', heading: HeadingLevel.HEADING_2 }),
      new Paragraph({
        children: [
          new TextRun({ text: '1. Kiến thức: ', bold: true }),
          new TextRun(String(objectives.knowledge || '')),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({ text: '2. Năng lực: ', bold: true }),
          new TextRun(String(objectives.competencies || '')),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({ text: '3. Phẩm chất: ', bold: true }),
          new TextRun(String(objectives.qualities || '')),
        ],
      }),
      new Paragraph({ text: '' }),
      new Paragraph({ text: '4. Mã chỉ báo Năng lực số / An toàn mạng tích hợp:', heading: HeadingLevel.HEADING_3 }),
      ...(Array.isArray(content.digitalIndicators) && content.digitalIndicators.length > 0
        ? content.digitalIndicators.map((ind: unknown) => {
            const i = (ind && typeof ind === 'object' ? ind : {}) as Record<string, unknown>;
            return new Paragraph({
              children: [
                new TextRun({ text: `[${String(i.code || '')}] `, bold: true }),
                new TextRun(String(i.requirement || '')),
              ],
            });
          })
        : [new Paragraph('Chưa chọn mã chỉ báo tích hợp.')]),
      new Paragraph({ text: 'II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU', heading: HeadingLevel.HEADING_2 }),
      new Paragraph(String(content.materials || 'Máy chiếu, phiếu học tập, sách giáo khoa.')),
      new Paragraph({ text: '' }),
      new Paragraph({ text: 'III. TIẾN TRÌNH DẠY HỌC', heading: HeadingLevel.HEADING_2 })
    );

    const activities = Array.isArray(content.activities) ? content.activities : [];
    activities.forEach((raw: unknown, idx: number) => {
      const act = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `Hoạt động ${idx + 1}: ${String(act.name || '')}`,
              bold: true,
            }),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({ text: '- Mục tiêu: ', bold: true }),
            new TextRun(String(act.goal || '')),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({ text: '- Nội dung & Tổ chức thực hiện: ', bold: true }),
            new TextRun(String(act.process || '')),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({ text: '- Sản phẩm: ', bold: true }),
            new TextRun(String(act.product || '')),
          ],
        }),
        new Paragraph({ text: '' })
      );
    });
  }

  const doc = new Document({
    sections: [{ children }],
  });

  return Packer.toBuffer(doc);
}

export async function buildExamDocxBuffer(params: {
  title: string;
  items: { sequenceNo: number; points: number; prompt: string; options?: string[] }[];
}): Promise<Buffer> {
  const children: Paragraph[] = [
    new Paragraph({
      text: params.title.toUpperCase(),
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
    }),
    new Paragraph({ text: '' }),
  ];

  params.items.forEach((item) => {
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: `Câu ${item.sequenceNo} (${item.points} điểm): `, bold: true }),
          new TextRun(item.prompt),
        ],
      })
    );
    if (item.options && item.options.length > 0) {
      item.options.forEach((opt) => {
        children.push(new Paragraph({ text: `   ${opt}` }));
      });
    }
    children.push(new Paragraph({ text: '' }));
  });

  const doc = new Document({ sections: [{ children }] });
  return Packer.toBuffer(doc);
}

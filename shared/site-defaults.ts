import type { BlogBlock, BlogPostInput, SiteContent, SiteItem, SiteSection, SiteSectionType } from './site';

/** Short random id for sections, items and blocks. */
export function newSiteId(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

const item = (fields: Omit<SiteItem, 'id'>): SiteItem => ({ id: newSiteId('it'), ...fields } as SiteItem);

/** A new, filled-in section of a type, for "Thêm khối" in the editor and for the first content. */
export function newSection(type: SiteSectionType): SiteSection {
  const section = (data: SiteSection['data']): SiteSection => ({ id: newSiteId('sec'), type, visible: true, data });
  switch (type) {
    case 'hero': return section({
      navLabel: '',
      eyebrow: 'Nền tảng học tiếng Anh THCS – THPT',
      title: 'Học tiếng Anh vững vàng,',
      highlight: 'tiến bộ mỗi ngày',
      subtitle: 'Study with Rosy là nơi học sinh làm bài tập, luyện đề và nhận phản hồi; còn giáo viên giao bài, chấm và theo dõi tiến độ của cả lớp — tất cả trong một nền tảng.',
      primaryLabel: 'Trải nghiệm ngay',
      secondaryLabel: 'Tìm hiểu thêm',
      image: '',
      badges: [
        item({ text: 'Bài tập & đề kiểm tra trực tuyến' }),
        item({ text: 'Phản hồi chi tiết từng câu' }),
        item({ text: 'Theo dõi tiến độ rõ ràng' }),
      ],
    });
    case 'features': return section({
      navLabel: 'Tính năng',
      eyebrow: 'Nền tảng học tập',
      title: 'Mọi thứ cần cho một lớp học tiếng Anh hiệu quả',
      subtitle: 'Từ giao bài đến chữa đề trên lớp, mỗi bước đều gọn gàng để thầy cô có thêm thời gian cho học sinh.',
      items: [
        item({ icon: 'file', title: 'Giao bài trong vài phút', text: 'Tạo bài tập và đề kiểm tra từ ảnh, PDF hoặc văn bản; giao cho một hay nhiều lớp cùng lúc.' }),
        item({ icon: 'check', title: 'Chấm nhanh, phản hồi rõ', text: 'Trắc nghiệm được chấm tự động; giáo viên duyệt điểm và gửi nhận xét cho từng em.' }),
        item({ icon: 'chart', title: 'Thấy ngay lỗ hổng kiến thức', text: 'Phân tích theo lớp và theo đề: câu nào sai nhiều, chủ điểm ngữ pháp nào cần ôn lại.' }),
        item({ icon: 'pen', title: 'Chữa đề sinh động trên lớp', text: 'Highlight, ghi chú, vẽ trực tiếp lên đề và mở đáp án từng câu khi giảng.' }),
        item({ icon: 'sparkles', title: 'Gợi ý ôn tập bằng AI', text: 'Gợi ý nội dung ôn tập dựa trên kết quả thật của lớp, lưu lại để xem lại khi cần.' }),
        item({ icon: 'users', title: 'Học sinh theo sát tiến độ', text: 'Mỗi em có góc học tập riêng: bài cần làm, điểm số và lời nhận xét của cô.' }),
      ],
    });
    case 'about': return section({
      navLabel: 'Về cô Rosy',
      eyebrow: 'Về cô Rosy',
      title: 'Người đồng hành cùng các em trên hành trình tiếng Anh',
      subtitle: 'Giáo viên Tiếng Anh với kinh nghiệm và đam mê giảng dạy',
      name: 'Nguyễn Thị Tuyết Nhung',
      role: 'Giáo viên Tiếng Anh · IELTS 8.0',
      photo: '',
      paragraphs: [
        item({ text: 'Cô Rosy (Nguyễn Thị Tuyết Nhung) tốt nghiệp loại Giỏi khoa sư phạm Tiếng Anh, Trường Đại học Ngoại ngữ, và đạt IELTS 8.0 overall.' }),
        item({ text: 'Cô có 6 năm kinh nghiệm dạy tiếng Anh THCS và THPT, cùng 2 năm luyện thi IELTS. Với cô, mỗi học sinh đều có thể tiến bộ khi được học đúng trọng tâm và được động viên đúng lúc.' }),
      ],
      highlights: [
        item({ value: '8.0', label: 'IELTS overall' }),
        item({ value: '6 năm', label: 'Dạy tiếng Anh THCS – THPT' }),
        item({ value: '2 năm', label: 'Luyện thi IELTS' }),
      ],
      hobbiesTitle: 'Ngoài giờ lên lớp',
      hobbies: [
        item({ icon: 'book', text: 'Đọc sách' }),
        item({ icon: 'tv', text: 'Xem game show' }),
      ],
      quote: 'Học tiếng Anh không phải là cuộc đua — mỗi ngày tiến thêm một chút là đủ.',
    });
    case 'blog': return section({
      navLabel: 'Blog',
      eyebrow: 'Blog',
      title: 'Góc chia sẻ của cô Rosy',
      subtitle: 'Kinh nghiệm học tiếng Anh, mẹo làm bài và những câu chuyện nhỏ từ lớp học.',
      count: '3',
    });
    case 'contact': return section({
      navLabel: 'Liên hệ',
      eyebrow: 'Hợp tác & liên hệ',
      title: 'Cùng nhau mang tiếng Anh đến gần hơn với học sinh',
      subtitle: 'Nhà trường, trung tâm hay phụ huynh muốn hợp tác, đăng ký học hoặc cần tư vấn — hãy để lại thông tin, cô Rosy sẽ liên hệ lại sớm.',
      partnerTitle: 'Hợp tác với Study with Rosy',
      partnerPoints: [
        item({ text: 'Dùng nền tảng cho lớp học, nhóm giáo viên hoặc trường học' }),
        item({ text: 'Xây dựng bộ đề, bài tập theo chương trình riêng' }),
        item({ text: 'Lớp học, luyện thi THCS – THPT và IELTS' }),
      ],
      email: '',
      phone: '',
      zalo: '',
      facebook: '',
      address: '',
      formTitle: 'Để lại thông tin liên hệ',
    });
    case 'cta': return section({
      navLabel: '',
      title: 'Sẵn sàng bắt đầu?',
      text: 'Đăng nhập để vào lớp học, làm bài và theo dõi tiến độ của mình ngay hôm nay.',
      buttonLabel: 'Trải nghiệm ngay',
    });
    case 'text': return section({
      navLabel: '',
      eyebrow: '',
      title: 'Tiêu đề mới',
      body: 'Nội dung của khối. Bấm vào để sửa.',
    });
  }
}

/** The landing page before the admin edits anything. */
export function defaultSiteContent(): SiteContent {
  return { sections: (['hero', 'features', 'about', 'blog', 'contact', 'cta'] as SiteSectionType[]).map(newSection) };
}

const block = (type: BlogBlock['type'], text: string): BlogBlock => ({ id: newSiteId('b'), type, text });

/** The first blog post: an introduction to cô Rosy, published so the blog is not empty. */
export function defaultBlogPost(): BlogPostInput {
  return {
    title: 'Gặp gỡ cô Rosy – Nguyễn Thị Tuyết Nhung',
    slug: 'gap-go-co-rosy-nguyen-thi-tuyet-nhung',
    excerpt: 'Từ giảng đường khoa Ngôn ngữ Anh đến 6 năm đứng lớp THCS – THPT và hành trình luyện thi IELTS: câu chuyện của cô Rosy và cách cô đồng hành cùng học sinh.',
    coverUrl: null,
    published: true,
    blocks: [
      block('paragraph', 'Nếu bạn là học sinh của lớp Study with Rosy, chắc hẳn bạn đã quen với giọng nói vui vẻ và những lời động viên của cô Rosy. Hôm nay, hãy cùng tìm hiểu thêm về cô — Nguyễn Thị Tuyết Nhung.'),
      block('heading', 'Nền tảng vững chắc'),
      block('paragraph', 'Cô Rosy tốt nghiệp loại Giỏi khoa Ngôn ngữ Anh, Trường Đại học Ngoại ngữ, và đạt IELTS 8.0 overall. Nền tảng này giúp cô hiểu rõ cả kiến thức trong sách giáo khoa lẫn yêu cầu của các kỳ thi tiếng Anh quốc tế.'),
      block('heading', 'Kinh nghiệm đứng lớp'),
      block('list', '6 năm dạy tiếng Anh cho học sinh THCS và THPT\n2 năm luyện thi IELTS\nĐồng hành cùng học sinh qua các kỳ kiểm tra trên lớp, thi chuyển cấp và thi chứng chỉ'),
      block('paragraph', 'Qua nhiều năm đứng lớp, cô nhận ra mỗi học sinh có một nhịp học riêng. Vì vậy cô luôn chú ý đến những lỗi sai nhỏ nhất, giải thích rõ "vì sao" chứ không chỉ "là gì", để các em tự tin khi gặp dạng bài tương tự.'),
      block('quote', 'Học tiếng Anh không phải là cuộc đua — mỗi ngày tiến thêm một chút là đủ.'),
      block('heading', 'Ngoài giờ lên lớp'),
      block('paragraph', 'Khi không ở trên lớp, cô Rosy thích đọc sách và xem các chương trình game show. Những cuốn sách hay và những trò chơi thú vị cũng thường trở thành chất liệu cho các tiết học sinh động của cô.'),
      block('heading', 'Vì sao có Study with Rosy?'),
      block('paragraph', 'Study with Rosy ra đời để việc học và dạy tiếng Anh gọn gàng hơn: học sinh làm bài và nhận phản hồi ngay trên nền tảng, còn cô có thêm thời gian để theo sát từng em. Hẹn gặp các bạn trong những bài viết tiếp theo!'),
    ],
  };
}

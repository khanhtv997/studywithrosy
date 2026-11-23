import type { BlogBlock, BlogPostInput } from './site';
import { newSiteId } from './site-defaults';

/*
 * Blog posts written for students (THCS – THPT): grammar, pronunciation and study tips.
 * Added once to every site (see SiteService.ensureSeeded); after that the admin edits or removes them freely.
 */

const p = (text: string): BlogBlock => ({ id: newSiteId('b'), type: 'paragraph', text });
const h = (text: string): BlogBlock => ({ id: newSiteId('b'), type: 'heading', text });
const ul = (...lines: string[]): BlogBlock => ({ id: newSiteId('b'), type: 'list', text: lines.join('\n') });
const q = (text: string): BlogBlock => ({ id: newSiteId('b'), type: 'quote', text });
const post = (slug: string, title: string, excerpt: string, blocks: BlogBlock[]): BlogPostInput =>
  ({ slug, title, excerpt, coverUrl: null, published: true, blocks });

/** Newest first: the first post gets the most recent date. */
export function blogPack(): BlogPostInput[] {
  return [
    post('phat-am-duoi-ed-va-s-es', 'Mẹo phát âm đuôi -ed và -s/-es không bao giờ sai',
      'Dạng bài "chọn từ có phần gạch chân phát âm khác" xuất hiện trong hầu hết các đề kiểm tra. Chỉ cần nhớ vài quy tắc dưới đây là em gỡ điểm dễ dàng.', [
        p('Trong các đề kiểm tra THCS và thi vào lớp 10, câu hỏi phát âm đuôi -ed và -s/-es gần như lúc nào cũng có. Điều quan trọng là: quy tắc dựa vào ÂM cuối của từ gốc, không phải CHỮ cái cuối.'),
        h('Đuôi -ed có 3 cách đọc'),
        ul(
          '/ɪd/ khi từ gốc kết thúc bằng âm /t/ hoặc /d/: wanted, needed, decided, visited',
          '/t/ khi từ gốc kết thúc bằng âm vô thanh /p/, /k/, /f/, /s/, /ʃ/, /tʃ/, /θ/: stopped, looked, laughed, missed, washed, watched',
          '/d/ với các trường hợp còn lại: played, cleaned, lived, opened, called',
        ),
        q('Mẹo nhớ âm /t/: "Khi Sang Sông Phải Chờ Thu Phí" — k, s, sh, p, ch, th, f (gh, ph cũng đọc /f/).'),
        p('Chú ý "laughed" đọc /t/ vì "gh" ở đây phát âm là /f/; còn "fixed" đọc /t/ vì "x" phát âm là /ks/.'),
        h('Một số tính từ đuôi -ed đặc biệt đọc là /ɪd/'),
        ul('naked (trần trụi)', 'wicked (độc ác)', 'beloved (yêu dấu)', 'sacred (thiêng liêng)', 'ragged (rách rưới)', 'crooked (cong, quanh co)', 'learned (uyên bác — khi là tính từ)', 'aged (cao tuổi — khi là tính từ)'),
        h('Đuôi -s/-es cũng có 3 cách đọc'),
        ul(
          '/ɪz/ khi từ gốc kết thúc bằng âm /s/, /z/, /ʃ/, /ʒ/, /tʃ/, /dʒ/ (thường là chữ s, ss, ce, se, x, z, sh, ch, ge): buses, boxes, washes, watches, changes',
          '/s/ khi từ gốc kết thúc bằng âm vô thanh /p/, /t/, /k/, /f/, /θ/: stops, cats, books, laughs, months',
          '/z/ với các trường hợp còn lại: plays, dogs, pens, rooms, goes',
        ),
        q('Mẹo nhớ âm /s/: "Thời Phong Kiến Phương Tây" — th, p, k, f, t.'),
        h('Luyện ngay'),
        p('Chọn từ có đuôi phát âm khác: A. wanted  B. needed  C. stopped  D. decided. Đáp án là C, vì "stopped" đọc /t/, các từ còn lại đọc /ɪd/.'),
      ]),

    post('hien-tai-don-va-hien-tai-tiep-dien', 'Phân biệt thì hiện tại đơn và hiện tại tiếp diễn',
      'Hai thì đầu tiên em học nhưng cũng hay nhầm nhất. Cùng xem cách dùng, dấu hiệu nhận biết và những động từ "không bao giờ chia tiếp diễn".', [
        h('Hiện tại đơn (Present Simple)'),
        p('Công thức: S + V(s/es). Phủ định và nghi vấn dùng do/does: She doesn\'t like coffee. Do you play football?'),
        ul(
          'Thói quen, việc lặp lại: I get up at 6 every morning.',
          'Sự thật hiển nhiên: The sun rises in the east.',
          'Lịch trình, thời gian biểu: The train leaves at 7 p.m.',
          'Dấu hiệu: always, usually, often, sometimes, rarely, never, every day/week, once a week...',
        ),
        h('Hiện tại tiếp diễn (Present Continuous)'),
        p('Công thức: S + am/is/are + V-ing. Ví dụ: They are playing badminton now.'),
        ul(
          'Việc đang xảy ra lúc nói: Look! It is raining.',
          'Việc tạm thời trong giai đoạn này: I am staying with my aunt this week.',
          'Kế hoạch đã sắp xếp trong tương lai gần: We are visiting Hue next Sunday.',
          'Dấu hiệu: now, right now, at the moment, at present, Look!, Listen!, Be quiet!',
        ),
        h('Động từ chỉ trạng thái — không chia tiếp diễn'),
        p('Những động từ chỉ suy nghĩ, cảm xúc, sở hữu, giác quan thường chỉ dùng ở thì đơn:'),
        ul('know, understand, believe, remember, think (= cho rằng)', 'like, love, hate, want, need, prefer', 'have (= sở hữu), own, belong', 'see, hear, smell, taste (khi chỉ giác quan)'),
        p('Đúng: I know the answer. Sai: I am knowing the answer.'),
        q('Mẹo: nếu câu có "always" mang ý phàn nàn thì lại dùng tiếp diễn — He is always coming late! (Cậu ấy lúc nào cũng đến muộn!)'),
      ]),

    post('hien-tai-hoan-thanh-va-qua-khu-don', 'Hiện tại hoàn thành hay quá khứ đơn? Chọn đúng trong 3 giây',
      'Câu hỏi muôn thuở: "Khi nào dùng have done, khi nào dùng did?" Bí quyết nằm ở việc thời gian có được xác định hay không.', [
        h('Quá khứ đơn: thời gian đã xác định, đã kết thúc'),
        p('Công thức: S + V2/ed. Dùng khi hành động xảy ra và kết thúc tại một thời điểm rõ ràng trong quá khứ.'),
        ul('I visited Da Lat last summer.', 'She finished her homework two hours ago.', 'Dấu hiệu: yesterday, last week/month/year, ago, in 2020, when I was a child...'),
        h('Hiện tại hoàn thành: không nói rõ thời điểm, hoặc còn liên quan đến hiện tại'),
        p('Công thức: S + have/has + V3/ed.'),
        ul(
          'Trải nghiệm (không cần biết khi nào): I have been to Ha Long Bay twice.',
          'Bắt đầu trong quá khứ, kéo dài đến nay: We have learnt English for five years.',
          'Vừa mới xảy ra, kết quả còn ở hiện tại: I have just lost my key.',
          'Dấu hiệu: just, already, yet, ever, never, since, for, so far, recently, up to now',
        ),
        h('Since hay for?'),
        ul('since + mốc thời gian: since 2019, since Monday, since I was ten', 'for + khoảng thời gian: for three years, for a long time, for two weeks'),
        h('Cấu trúc hay gặp trong bài viết lại câu'),
        ul(
          'I started learning English 5 years ago. → I have learnt English for 5 years.',
          'This is the first time I have eaten sushi. → I have never eaten sushi before.',
          'The last time I saw him was in May. → I haven\'t seen him since May.',
        ),
        q('Câu hỏi nhanh để tự kiểm tra: "Có thời điểm cụ thể trong quá khứ không?" Có → quá khứ đơn. Không → hiện tại hoàn thành.'),
      ]),

    post('cau-dieu-kien-loai-1-2-3', 'Câu điều kiện loại 1, 2, 3 — bảng tóm tắt dễ nhớ',
      'Câu điều kiện xuất hiện trong mọi đề thi. Nắm chắc ba loại cơ bản và cách đảo ngữ là em tự tin làm bài viết lại câu.', [
        h('Loại 1: có thể xảy ra ở hiện tại hoặc tương lai'),
        p('If + S + V(s/es), S + will/can/may + V.'),
        p('If it rains tomorrow, we will stay at home.'),
        h('Loại 2: không có thật ở hiện tại'),
        p('If + S + V2/ed (to be dùng "were" cho mọi ngôi), S + would/could + V.'),
        p('If I were you, I would study harder. (Thực tế: tôi không phải là bạn.)'),
        h('Loại 3: không có thật trong quá khứ'),
        p('If + S + had + V3/ed, S + would/could + have + V3/ed.'),
        p('If she had left earlier, she wouldn\'t have missed the bus. (Thực tế: cô ấy đã đi muộn và lỡ xe.)'),
        h('Unless = If ... not'),
        p('Unless you hurry, you will be late. = If you don\'t hurry, you will be late.'),
        h('Đảo ngữ câu điều kiện (lớp 9 – lớp 12)'),
        ul(
          'Loại 1: Should + S + V, ...  → Should you need help, call me.',
          'Loại 2: Were + S + to V / Were + S + ..., ...  → Were I rich, I would travel the world.',
          'Loại 3: Had + S + V3, ...  → Had I known the truth, I would have told you.',
        ),
        q('Mẹo nhớ: lùi một thì so với thực tế. Thực tế hiện tại → dùng quá khứ (loại 2); thực tế quá khứ → dùng quá khứ hoàn thành (loại 3).'),
      ]),

    post('cau-bi-dong-passive-voice', 'Câu bị động: 3 bước chuyển câu không sai',
      'Chuyển câu chủ động sang bị động là dạng bài quen thuộc. Chỉ với ba bước và một bảng "be" theo từng thì, em sẽ làm nhanh và chính xác.', [
        p('Câu bị động dùng khi ta muốn nhấn mạnh đối tượng chịu tác động, hoặc khi không biết, không cần nói ai làm việc đó.'),
        h('Ba bước chuyển câu'),
        ul(
          'Bước 1: Lấy tân ngữ của câu chủ động làm chủ ngữ của câu bị động.',
          'Bước 2: Chia "be" theo đúng thì của câu gốc, rồi thêm V3/ed.',
          'Bước 3: Thêm "by + người làm" nếu cần (bỏ đi nếu là people, someone, they...).',
        ),
        p('Ví dụ: My mother cooks dinner. → Dinner is cooked by my mother.'),
        h('Bảng "be" theo thì'),
        ul(
          'Hiện tại đơn: am/is/are + V3 — English is spoken all over the world.',
          'Hiện tại tiếp diễn: am/is/are being + V3 — The house is being painted.',
          'Hiện tại hoàn thành: have/has been + V3 — The letter has been sent.',
          'Quá khứ đơn: was/were + V3 — This bridge was built in 1990.',
          'Tương lai đơn: will be + V3 — The results will be announced tomorrow.',
          'Động từ khuyết thiếu: can/must/should + be + V3 — Homework must be done before class.',
        ),
        h('Bị động với động từ tường thuật'),
        p('People say that he is a good teacher. → It is said that he is a good teacher. → He is said to be a good teacher.'),
        q('Lưu ý: các động từ không có tân ngữ (happen, arrive, die, sleep...) không chuyển được sang bị động.'),
      ]),

    post('menh-de-quan-he-who-which-that', 'Mệnh đề quan hệ: who, which, that, whose, where',
      'Nối hai câu bằng đại từ quan hệ giúp bài viết mạch lạc hơn. Bài này giúp em chọn đúng đại từ và biết khi nào được dùng "that".', [
        h('Các đại từ và trạng từ quan hệ'),
        ul(
          'who: thay cho người, làm chủ ngữ — The girl who is singing is my sister.',
          'whom: thay cho người, làm tân ngữ — The man whom you met is my teacher.',
          'which: thay cho vật — The book which I bought is interesting.',
          'that: thay cho người hoặc vật (trong mệnh đề xác định)',
          'whose: chỉ sở hữu — The boy whose bike was stolen is crying.',
          'where = in/at which: chỉ nơi chốn — This is the village where I was born.',
          'when = in/on which: chỉ thời gian — I remember the day when we first met.',
        ),
        h('Khi nào KHÔNG được dùng "that"?'),
        ul('Sau dấu phẩy (mệnh đề không xác định): My father, who is a doctor, works in Hanoi.', 'Ngay sau giới từ: The house in which I live... (không viết "in that")'),
        h('Khi nào BẮT BUỘC dùng "that"?'),
        ul('Sau so sánh nhất: She is the best student that I have ever taught.', 'Sau all, everything, nothing, the only, the first...', 'Khi thay cho cả người và vật: I saw the man and his dog that were running in the park.'),
        h('Rút gọn đại từ quan hệ'),
        p('Khi đại từ quan hệ làm tân ngữ trong mệnh đề xác định, có thể bỏ đi: The film (which) we watched last night was great.'),
        q('Mẹo: nhìn ngay sau chỗ trống. Nếu là động từ → cần đại từ làm chủ ngữ (who/which/that). Nếu là chủ ngữ + động từ → có thể là whom/which/that hoặc bỏ trống.'),
      ]),

    post('cau-tuong-thuat-reported-speech', 'Câu tường thuật: lùi thì và đổi trạng từ',
      'Thuật lại lời người khác nói không khó nếu em nhớ hai việc: lùi thì của động từ và đổi các từ chỉ thời gian, nơi chốn.', [
        h('Lùi thì'),
        ul(
          'Hiện tại đơn → Quá khứ đơn: "I am tired." → She said (that) she was tired.',
          'Hiện tại tiếp diễn → Quá khứ tiếp diễn',
          'Hiện tại hoàn thành → Quá khứ hoàn thành',
          'Quá khứ đơn → Quá khứ hoàn thành',
          'will → would, can → could, may → might, must → had to',
        ),
        h('Đổi đại từ, trạng từ'),
        ul(
          'now → then',
          'today → that day, tonight → that night',
          'tomorrow → the next day / the following day',
          'yesterday → the day before / the previous day',
          'last week → the week before, next week → the following week',
          'here → there, this → that, these → those, ago → before',
        ),
        h('Câu hỏi tường thuật'),
        ul(
          'Câu hỏi Yes/No: dùng if/whether — "Do you like music?" → He asked me if I liked music.',
          'Câu hỏi có từ để hỏi: giữ từ để hỏi, đưa về trật tự câu kể — "Where do you live?" → She asked me where I lived.',
        ),
        h('Câu mệnh lệnh, lời khuyên'),
        p('"Close the door, please." → He asked me to close the door. "Don\'t be late." → The teacher told us not to be late.'),
        q('Không lùi thì khi động từ tường thuật ở hiện tại (He says...) hoặc khi nói về sự thật hiển nhiên: The teacher said the earth goes around the sun.'),
      ]),

    post('so-sanh-hon-so-sanh-nhat', 'So sánh hơn, so sánh nhất và so sánh kép',
      'Từ "taller" đến "the more, the merrier": tổng hợp các cấu trúc so sánh hay gặp, kèm danh sách tính từ bất quy tắc cần thuộc.', [
        h('Tính từ ngắn (1 âm tiết, hoặc 2 âm tiết tận cùng -y)'),
        ul('So sánh hơn: adj-er + than — Tom is taller than Nam.', 'So sánh nhất: the + adj-est — Mai is the tallest in my class.', 'happy → happier → the happiest; big → bigger → the biggest (gấp đôi phụ âm cuối)'),
        h('Tính từ dài (2 âm tiết trở lên)'),
        ul('So sánh hơn: more + adj + than — This book is more interesting than that one.', 'So sánh nhất: the most + adj — It is the most beautiful place I have ever seen.'),
        h('Bất quy tắc — phải thuộc lòng'),
        ul('good / well → better → the best', 'bad / badly → worse → the worst', 'many / much → more → the most', 'little → less → the least', 'far → farther / further → the farthest / the furthest'),
        h('So sánh bằng'),
        p('as + adj/adv + as: She runs as fast as her brother. Phủ định: not as/so + adj + as.'),
        h('So sánh kép'),
        ul(
          'Càng... càng...: The + so sánh hơn + S + V, the + so sánh hơn + S + V — The more you practise, the better you speak.',
          'Ngày càng...: so sánh hơn + and + so sánh hơn — It is getting hotter and hotter. Life is becoming more and more expensive.',
        ),
        q('Mẹo: "the more, the merrier" (càng đông càng vui) là câu quen thuộc giúp em nhớ cấu trúc so sánh kép.'),
      ]),

    post('cau-uoc-wish', 'Câu ước với "wish" và "if only"',
      'Ước cho hiện tại, quá khứ hay tương lai đều có công thức riêng. Bí quyết vẫn là "lùi một thì" so với thực tế.', [
        h('Ước ở hiện tại (trái với thực tế hiện tại)'),
        p('S + wish(es) + S + V2/ed (to be dùng "were").'),
        p('I wish I were taller. (Thực tế: tôi không cao.) She wishes she had a laptop.'),
        h('Ước ở quá khứ (tiếc nuối việc đã xảy ra)'),
        p('S + wish(es) + S + had + V3/ed.'),
        p('I wish I had studied harder for the test. (Thực tế: tôi đã không học chăm.)'),
        h('Ước ở tương lai (mong điều gì đó thay đổi)'),
        p('S + wish(es) + S + would/could + V.'),
        p('I wish it would stop raining. I wish you could come to my party.'),
        h('If only — nhấn mạnh hơn'),
        p('"If only" dùng giống "wish" nhưng cảm xúc mạnh hơn: If only I knew the answer! If only I hadn\'t said that.'),
        q('Bài viết lại câu hay gặp: I don\'t have a bike. → I wish I had a bike.'),
      ]),

    post('v-ing-hay-to-v', 'V-ing hay to V? Danh sách động từ cần nhớ',
      'Sau enjoy là V-ing, sau want là to V, còn remember, stop, try thì nghĩa thay đổi theo từng dạng. Cùng hệ thống lại cho dễ nhớ.', [
        h('Động từ + V-ing'),
        ul('enjoy, mind, avoid, finish, practise, keep, suggest, consider, deny, miss, admit, risk', 'like, love, hate (thói quen, sở thích)', 'Sau giới từ: interested in, good at, look forward to, be used to — I look forward to hearing from you.'),
        h('Động từ + to V'),
        ul('want, hope, decide, plan, agree, refuse, promise, afford, manage, learn, expect, would like'),
        h('Động từ + tân ngữ + to V'),
        ul('ask, tell, want, invite, advise, allow, encourage, remind — My parents encourage me to read more.'),
        h('Nghĩa thay đổi theo dạng'),
        ul(
          'stop doing (thôi làm) — stop to do (dừng lại để làm): He stopped smoking. / He stopped to smoke.',
          'remember doing (nhớ đã làm) — remember to do (nhớ phải làm): Remember to lock the door.',
          'forget doing (quên đã làm) — forget to do (quên phải làm)',
          'try doing (thử làm) — try to do (cố gắng làm): Try to finish on time.',
          'regret doing (hối hận đã làm) — regret to do (lấy làm tiếc phải báo)',
        ),
        q('Mẹo: to V thường hướng về tương lai (việc sắp làm), V-ing thường nói về việc đã, đang hoặc thường làm.'),
      ]),

    post('7-meo-hoc-tu-vung-nho-lau', '7 mẹo học từ vựng tiếng Anh nhớ lâu',
      'Học trước quên sau là chuyện thường gặp. Đây là những cách cô Rosy hay hướng dẫn các em để từ mới "ở lại" lâu hơn.', [
        ul(
          'Học theo chủ đề: gom từ vựng về trường học, gia đình, môi trường... thay vì học rời rạc.',
          'Học cả cụm, không chỉ một từ: "make a decision", "do homework", "take a photo" giúp em dùng đúng ngay.',
          'Đặt câu với từ mới về chính cuộc sống của em: câu càng gần gũi, càng dễ nhớ.',
          'Ôn lại theo khoảng cách tăng dần: sau 1 ngày, 3 ngày, 1 tuần, 2 tuần, 1 tháng.',
          'Dùng thẻ từ (flashcard): mặt trước là từ tiếng Anh, mặt sau là nghĩa, phiên âm và một câu ví dụ.',
          'Học họ từ: success (n) – succeed (v) – successful (adj) – successfully (adv). Rất có ích cho dạng bài điền dạng đúng của từ.',
          'Đọc và nghe những gì em thích: truyện ngắn, bài hát, video — gặp lại từ trong ngữ cảnh là cách nhớ tự nhiên nhất.',
        ),
        q('Mỗi ngày 5 từ, đều đặn trong một năm là hơn 1.800 từ. Quan trọng không phải học nhiều, mà là học đều.'),
      ]),

    post('meo-lam-bai-thi-tieng-anh-vao-lop-10', 'Mẹo làm bài thi tiếng Anh vào lớp 10',
      'Phân bổ thời gian hợp lý và làm đúng thứ tự giúp em không mất điểm oan. Một vài kinh nghiệm thực tế trước ngày thi.', [
        h('Trước khi làm bài'),
        ul('Đọc lướt toàn bộ đề trong 2–3 phút để biết có những dạng bài nào.', 'Làm phần chắc chắn trước: phát âm, trọng âm, ngữ pháp, từ vựng.'),
        h('Phần ngữ pháp, từ vựng'),
        ul('Gạch chân dấu hiệu nhận biết thì: since, for, ago, already, at the moment...', 'Với câu điền dạng từ, xác định từ loại cần điền trước (danh từ, động từ, tính từ hay trạng từ), sau đó mới tìm từ.'),
        h('Phần đọc hiểu'),
        ul('Đọc câu hỏi trước, sau đó mới đọc bài để tìm ý.', 'Tìm từ khoá trong câu hỏi, dò trong bài những từ giống hoặc đồng nghĩa.', 'Cẩn thận với đáp án "nghe có vẻ đúng" nhưng không được nhắc đến trong bài.'),
        h('Phần viết lại câu'),
        ul('Nhận diện cấu trúc đề muốn kiểm tra: bị động, câu điều kiện, câu ước, so sánh, tường thuật...', 'Viết xong đọc lại: câu mới phải giữ nguyên nghĩa câu gốc và đúng thì.'),
        h('Trước khi nộp bài'),
        ul('Dành 5 phút soát lại, đặc biệt là chính tả và việc tô đáp án.', 'Không để trống câu trắc nghiệm nào.'),
        q('Bình tĩnh là một nửa của thành công. Chúc các em thi thật tốt!'),
      ]),
  ];
}

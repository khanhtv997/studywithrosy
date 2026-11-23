/**
 * A cover drawn for posts that have no image: a notebook page in one of the site's colours, with
 * an English motif that matches the topic ("If…", "/t/ /d/ /ɪd/") and a small category label.
 * The colour and layout come from the post's address, so a post always gets the same cover.
 */

const TOPICS: { match: RegExp; motif: string; label: string }[] = [
  { match: /rosy|gap-go|gioi-thieu/, motif: 'Hello!', label: 'Câu chuyện' },
  { match: /phat-am|pronunciation/, motif: '/t/ /d/ /ɪd/', label: 'Phát âm' },
  { match: /hien-tai-hoan-thanh|present-perfect/, motif: 'have + V3', label: 'Thì' },
  { match: /hien-tai-don|tiep-dien|present/, motif: 'V(s/es)', label: 'Thì' },
  { match: /dieu-kien|conditional/, motif: 'If…', label: 'Ngữ pháp' },
  { match: /bi-dong|passive/, motif: 'be + V3', label: 'Ngữ pháp' },
  { match: /quan-he|relative/, motif: 'who · which', label: 'Ngữ pháp' },
  { match: /tuong-thuat|reported/, motif: 'said that…', label: 'Ngữ pháp' },
  { match: /so-sanh|compar/, motif: '-er · -est', label: 'Ngữ pháp' },
  { match: /wish|cau-uoc/, motif: 'I wish…', label: 'Ngữ pháp' },
  { match: /v-ing|to-v|gerund/, motif: 'V-ing / to V', label: 'Ngữ pháp' },
  { match: /tu-vung|vocab/, motif: 'ABC', label: 'Từ vựng' },
  { match: /bai-thi|lam-bai|on-thi|exam|kiem-tra|vao-lop/, motif: 'A+', label: 'Mẹo làm bài' },
  { match: /luyen-nghe|ky-nang-nghe|listening/, motif: 'Listen', label: 'Kỹ năng' },
  { match: /luyen-doc|doc-hieu|reading/, motif: 'Read', label: 'Kỹ năng' },
  { match: /luyen-viet|viet-luan|viet-doan|writing/, motif: 'Write', label: 'Kỹ năng' },
  { match: /luyen-noi|ky-nang-noi|speaking/, motif: 'Speak', label: 'Kỹ năng' },
];

const PALETTES = ['rose', 'sage', 'gold', 'plum', 'ink'] as const;

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function coverTopic(slug: string, title: string) {
  const key = `${slug} ${title}`.toLowerCase();
  return TOPICS.find(topic => topic.match.test(key)) ?? { motif: 'Aa', label: 'Blog' };
}

export function GeneratedCover({ slug, title, large = false }: { slug: string; title: string; large?: boolean }) {
  const seed = hash(slug || title);
  const palette = PALETTES[seed % PALETTES.length];
  const layout = (seed >> 3) % 3;
  const tilt = ((seed >> 6) % 7) - 3;
  const topic = coverTopic(slug, title);
  return <div className={`lp-gen-cover is-${palette} is-layout-${layout} ${large ? 'is-large' : ''}`} aria-hidden="true">
    <span className="lp-gen-sun" />
    <div className="lp-gen-page" style={{ transform: `rotate(${tilt * 0.6}deg)` }}>
      <span className="lp-gen-tape" />
      <span className="lp-gen-label">{topic.label}</span>
      <span className="lp-gen-motif">{topic.motif}</span>
      <svg className="lp-gen-scribble" viewBox="0 0 200 16" preserveAspectRatio="none"><path d="M3 11 C 40 3, 90 3, 120 8 S 175 14, 197 5" /></svg>
    </div>
    <span className="lp-gen-brand">Study with Rosy ✦</span>
  </div>;
}

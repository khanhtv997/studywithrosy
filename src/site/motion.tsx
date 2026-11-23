import { useEffect, useRef, useState, type RefObject } from 'react';

/** True when the visitor asked their system for less motion. */
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Elements with class "lp-reveal" slide in as they scroll into view. The page is fully visible
 * without this (no JS, reduced motion, or the editor): only when it runs does the root get
 * "lp-animate", which is what hides elements until they are revealed.
 */
export function useReveal(root: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    const element = root.current;
    if (!enabled || !element || prefersReducedMotion() || !('IntersectionObserver' in window)) return;
    element.classList.add('lp-animate');
    const seen = new WeakSet<Element>();
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    const watch = () => element.querySelectorAll('.lp-reveal:not(.is-in)').forEach(node => {
      if (seen.has(node)) return;
      seen.add(node);
      io.observe(node);
    });
    watch();
    // Sections and posts arrive after loading: watch for them too.
    const mo = new MutationObserver(watch);
    mo.observe(element, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); element.classList.remove('lp-animate'); };
  }, [root, enabled]);
}

/** A thin bar at the top of the window showing how far down the page the reader is. */
export function ScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.current?.style.setProperty('--progress', String(max > 0 ? Math.min(1, window.scrollY / max) : 0));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, []);
  return <div ref={bar} className="lp-progress" aria-hidden="true" />;
}

/**
 * A figure such as "8.0", "6 năm" or "500+" that counts up from zero the first time it is seen.
 * Text without a number is shown as it is.
 */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const match = /^(\D*?)(\d+(?:[.,]\d+)?)(.*)$/s.exec(value ?? '');
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    setShown(value);
    if (!match || prefersReducedMotion() || !('IntersectionObserver' in window) || !ref.current) return;
    const [, before, digits, after] = match;
    const separator = digits.includes(',') ? ',' : '.';
    const decimals = digits.split(/[.,]/)[1]?.length ?? 0;
    const target = Number(digits.replace(',', '.'));
    const format = (n: number) => `${before}${n.toFixed(decimals).replace('.', separator)}${after}`;
    setShown(format(0));
    let frame = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const duration = 1400;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        setShown(format(target * (1 - Math.pow(1 - t, 3))));
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(frame); };
    // The value string fully describes what to animate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <strong ref={ref} className={className} aria-label={value}>{shown}</strong>;
}

/** An endless strip of words (decorative; the same words are on the page in full). */
export function Ribbon({ words }: { words: string[] }) {
  const list = words.filter(Boolean);
  if (!list.length) return null;
  const strip = <span className="lp-ribbon-strip">{list.map((word, i) => <span key={i}>{word}<i aria-hidden="true">✦</i></span>)}</span>;
  return <div className="lp-ribbon" aria-hidden="true">
    <div className="lp-ribbon-track">{strip}{strip}</div>
  </div>;
}

/** Lets a picture lean slightly toward the pointer (CSS reads --tilt-x / --tilt-y). */
export function useTilt<T extends HTMLElement>(enabled = true) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element || prefersReducedMotion() || !window.matchMedia('(pointer: fine)').matches) return;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { element.style.setProperty('--tilt-x', x.toFixed(3)); element.style.setProperty('--tilt-y', y.toFixed(3)); });
    };
    const onLeave = () => { element.style.setProperty('--tilt-x', '0'); element.style.setProperty('--tilt-y', '0'); };
    element.addEventListener('pointermove', onMove);
    element.addEventListener('pointerleave', onLeave);
    return () => { cancelAnimationFrame(frame); element.removeEventListener('pointermove', onMove); element.removeEventListener('pointerleave', onLeave); };
  }, [enabled]);
  return ref;
}

import { useEffect, useState } from 'react';

/** Opening curtain, scroll progress, back to top, scroll reveals and card spotlight. */
export function Experience() {
  const [showTop, setShowTop] = useState(false);
  const [intro, setIntro] = useState(() => {
    try {
      return !sessionStorage.getItem('laha-intro') &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!intro) return;
    const timer = window.setTimeout(() => {
      try { sessionStorage.setItem('laha-intro', '1'); } catch { /* storage blocked */ }
      setIntro(false);
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [intro]);

  useEffect(() => {
    const seen = new WeakSet<Element>();
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);
      }),
      { threshold: 0.08 }
    );
    const scan = () =>
      document.querySelectorAll('main section:not(#top), main article').forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        el.classList.add('reveal');
        io.observe(el);
      });
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });

    const onScroll = () => {
      setShowTop(window.scrollY > 700);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      document.documentElement.style.setProperty('--progress', String(max > 0 ? window.scrollY / max : 0));
    };
    const onPointer = (e: PointerEvent) => {
      const card = (e.target as Element).closest?.('article');
      if (!(card instanceof HTMLElement)) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--x', `${e.clientX - r.left}px`);
      card.style.setProperty('--y', `${e.clientY - r.top}px`);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointer, { passive: true });
    onScroll();
    return () => {
      io.disconnect();
      mo.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointer);
    };
  }, []);

  return (
    <>
      <div className="laha-progress" aria-hidden="true" />
      {showTop && (
        <button type="button" className="laha-top" aria-label="العودة للأعلى / Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>↑</button>
      )}
      {intro && (
        <div className="laha-intro" onClick={() => setIntro(false)} aria-hidden="true">
          <span>لها</span>
          <i />
        </div>
      )}
    </>
  );
}

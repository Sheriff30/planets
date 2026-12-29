'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { dirOf, to } from '@/lib/lang';
import { useLanguage } from '@/lib/words-context';

const SWIPE = 70;

/** From one planet to the next, with the arrow keys, or a finger across the page. */
export function PlanetKeys({ before, after }: { before: string; after: string }) {
  const router = useRouter();
  const { lang } = useLanguage();
  useEffect(() => {
    const isRtl = dirOf(lang) === 'rtl';
    let from = { x: 0, y: 0 };
    const go = (isForward: boolean) => router.push(to(lang, isForward ? after : before));
    const handleKey = ({ key, target, altKey, ctrlKey, metaKey }: KeyboardEvent) => {
      if (
        altKey ||
        ctrlKey ||
        metaKey ||
        (target instanceof Element && target.closest('input, [role="menu"], [role="dialog"]'))
      )
        return;
      if (key === 'ArrowRight') go(!isRtl);
      if (key === 'ArrowLeft') go(isRtl);
    };
    const handleDown = ({ touches: [touch] }: TouchEvent) => {
      if (touch) from = { x: touch.clientX, y: touch.clientY };
    };
    const handleUp = ({ changedTouches: [touch] }: TouchEvent) => {
      if (!touch) return;
      const [across, down] = [touch.clientX - from.x, touch.clientY - from.y];
      if (Math.abs(across) > SWIPE && Math.abs(across) > Math.abs(down) * 2) go(across < 0 !== isRtl);
    };
    globalThis.addEventListener('keydown', handleKey);
    globalThis.addEventListener('touchstart', handleDown, { passive: true });
    globalThis.addEventListener('touchend', handleUp, { passive: true });
    return () => {
      globalThis.removeEventListener('keydown', handleKey);
      globalThis.removeEventListener('touchstart', handleDown);
      globalThis.removeEventListener('touchend', handleUp);
    };
  }, [router, lang, before, after]);
  return null;
}

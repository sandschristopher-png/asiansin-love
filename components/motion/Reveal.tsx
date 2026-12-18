'use client';

import { m } from 'framer-motion';
import type { ReactNode } from 'react';
import { EASE } from '@/components/motion/MotionProvider';

/**
 * A below-the-fold block that rises in once as it enters the viewport: opacity 0 -> 1 and 14px -> 0, 0.45s on the
 * shared curve. Transform and opacity only. Never use it on the hero photo or the h1.
 */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.45, ease: EASE, delay }}
    >
      {children}
    </m.div>
  );
}

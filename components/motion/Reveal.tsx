'use client';

import { m } from 'framer-motion';
import type { ReactNode } from 'react';
import { EASE } from '@/components/motion/MotionProvider';

/**
 * A below-the-fold block that settles in once as it enters the viewport: opacity 0 -> 1 and 16px -> 0 on the shared
 * editorial curve. Media frames add a whisper-subtle 0.985 -> 1 settle. Transform and opacity only. Never use it on
 * the hero photo or the h1.
 */
export function Reveal({
  children,
  delay = 0,
  variant = 'fade-up',
  className,
}: {
  children: ReactNode;
  delay?: number;
  variant?: 'fade-up' | 'media';
  className?: string;
}) {
  const isMedia = variant === 'media';
  return (
    <m.div
      className={className}
      initial={isMedia ? { opacity: 0, y: 16, scale: 0.985 } : { opacity: 0, y: 16 }}
      whileInView={isMedia ? { opacity: 1, y: 0, scale: 1 } : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: isMedia ? 0.58 : 0.5, ease: EASE, delay }}
    >
      {children}
    </m.div>
  );
}

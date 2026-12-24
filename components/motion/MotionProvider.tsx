'use client';

import { LazyMotion, MotionConfig, domMax } from 'framer-motion';
import type { ReactNode } from 'react';

/** The one editorial curve for every animation on the site: a quick start and a long, soft settle. Only the chat pill overshoots. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Site-wide motion settings. `reducedMotion="user"` drops transforms for visitors who ask for less motion, and the
 * `m` components only load the features below (domMax: the city-tab underline uses a shared layoutId).
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.24, ease: EASE }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

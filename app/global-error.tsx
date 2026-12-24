'use client';

import { useEffect } from 'react';
import { CrashPage } from '@/components/site/CrashPage';
import { reportError } from '@/lib/client/errors';

/** The last resort in the browser, when the root layout fails. It replaces the whole document. pages/500.tsx is the server's. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => reportError(error, 'global'), [error]);
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <CrashPage />
      </body>
    </html>
  );
}

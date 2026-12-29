/** Shown the moment a member page is tapped, while the server loads it: the page's shape in quiet blocks, no spinner. */
export function PageLoading() {
  return (
    <div className="mx-auto max-w-[1160px] px-5 py-12 sm:px-8 md:py-16" role="status">
      <span className="sr-only"><T>Loading</T></span>
      <div aria-hidden className="space-y-6">
        <div className="h-10 w-3/5 max-w-[360px] rounded-[8px] bg-ink/[0.06]" />
        <div className="h-4 w-4/5 max-w-[480px] rounded-[6px] bg-ink/[0.05]" />
        <div className="card h-56" />
        <div className="card h-40" />
      </div>
    </div>
  );
}import { T } from '@/components/i18n/T';


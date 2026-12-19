export default function RootLoading() {
  return (
    <div className="mx-auto max-w-[1160px] px-5 py-12 sm:px-8 md:py-16" aria-busy="true" aria-live="polite">
      <div className="h-4 w-36 rounded-[6px] bg-[#0D1B1E]/[0.05]" />
      <div className="mt-4 h-9 w-72 max-w-full rounded-[8px] bg-[#0D1B1E]/[0.06]" />
      <div className="mt-8 space-y-4">
        <div className="h-20 w-full rounded-[8px] bg-[#0D1B1E]/[0.04]" />
        <div className="h-20 w-full rounded-[8px] bg-[#0D1B1E]/[0.04]" />
      </div>
    </div>
  );
}

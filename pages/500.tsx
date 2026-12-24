import { CrashPage } from '@/components/site/CrashPage';

/** The only file under pages/: Next serves its own plain page when the server fails, unless this one exists. */
export default function ServerError() {
  return (
    <>
      <style>{'body{margin:0}'}</style>
      <CrashPage />
    </>
  );
}

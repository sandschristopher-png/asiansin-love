import { redirect } from 'next/navigation';

/** The console opens on the board report queue. The dating-era reports screen is archived in legacy/app/admin. */
export default function AdminHome() {
  redirect('/admin/reports');
}

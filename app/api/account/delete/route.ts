import { revalidateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { serviceDb } from '@/lib/server/clients'
import { releaseMeetups } from '@/lib/board/seatChanges'
import { stripeClient } from '@/lib/billing/stripeServer'

export const runtime = 'nodejs'


/** Storage folders keyed by the member id (Intro Card photos; legacy photos, verification selfies, voice notes). */
const USER_FOLDER_BUCKETS = ['avatars', 'user_photos', 'verifications', 'voice-notes', 'intro-photos', 'photos', 'moment-photos', 'profile-photos']

/**
 * Removes the member's files from storage. Best-effort: the account rows are already gone, so a
 * failure here is logged rather than reported to the member.
 */
async function purgeUserStorage(userId: string) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return
  const admin = createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  })
  for (const bucket of USER_FOLDER_BUCKETS) {
    try {
      for (;;) {
        const { data: files } = await admin.storage.from(bucket).list(userId, { limit: 100 })
        if (!files || files.length === 0) break
        const { error } = await admin.storage.from(bucket).remove(files.map((f) => `${userId}/${f.name}`))
        if (error) throw error
        if (files.length < 100) break
      }
    } catch (err) {
      console.warn(`[account/delete] storage purge failed for ${bucket}:`, err)
    }
  }
  await admin.storage
    .from('voice-intros')
    .remove([`${userId}.webm`, `${userId}.m4a`])
    .catch((err) => console.warn('[account/delete] voice intro purge failed:', err))
}

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Billing: cancel an active Local Pass at Stripe first, and refuse to delete if that fails, so nobody is billed after
  // their account is gone. (Earlier Google Play memberships are cancelled in Google Play; see /delete-account.)
  const admin = serviceDb()
  if (admin) {
    const { data: sub } = await admin.from('subscriptions').select('stripe_subscription_id, status').eq('user_id', user.id).maybeSingle()
    if (sub?.stripe_subscription_id && ['active', 'trialing', 'past_due', 'unpaid', 'paused', 'incomplete'].includes(sub.status as string)) {
      const stripe = stripeClient()
      try {
        if (!stripe) throw new Error('Stripe not configured')
        await stripe.subscriptions.cancel(sub.stripe_subscription_id as string)
      } catch (err) {
        console.error('[account/delete] Local Pass cancel failed:', err instanceof Error ? err.message : err)
        return NextResponse.json({ error: 'We could not cancel your Local Pass. Please email support before deleting.' }, { status: 502 })
      }
    }
    // Board content goes first, so nothing of this member stays visible even if the account function is slow.
    // Seats are given up first, so nobody is left expecting this member.
    await releaseMeetups(admin, user.id)
    await admin.from('hangout_tables').update({ status: 'cancelled' }).eq('host_id', user.id).in('status', ['open', 'full'])
    await admin.from('intro_cards').delete().eq('user_id', user.id)
    revalidateTag('board', { expire: 0 });
  }


  // The account itself, through the server only (every table row of theirs goes with it). Members cannot call this step
  // directly, so the Local Pass and seat steps above always run first.
  if (!admin) return NextResponse.json({ error: 'Could not delete the account. Please try again.' }, { status: 503 })
  const { error } = await admin.auth.admin.deleteUser(user.id)

  if (error) {
    console.error('[account/delete] failed:', error.message)
    return NextResponse.json({ error: 'Could not delete the account. Please try again.' }, { status: 500 })
  }

  await purgeUserStorage(user.id)

  // Sign out user session
  await supabase.auth.signOut()

  return NextResponse.json({ success: true })
}

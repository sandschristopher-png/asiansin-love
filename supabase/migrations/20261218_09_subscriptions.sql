-- =====================================================================
-- 20261218_09_subscriptions.sql        (meetin.asia: Local Pass via Stripe)
--
--   subscriptions          one row per member: their Stripe customer, subscription and its status. Written ONLY by
--                          /api/stripe/webhook (service role) after the Stripe signature has been verified. Members can
--                          read their own row and nothing else; there is no insert / update / delete grant for any
--                          client role, so entitlement columns cannot be written from the browser.
--   stripe_webhook_events  processed Stripe event ids (idempotency: a replayed event changes nothing).
--   has_local_pass(uid)    true while the subscription is active or trialing and the paid period has not ended.
--
-- Local Pass is a convenience layer. It never touches Met IRL counts, no-shows or any trust signal. Core features stay
-- free: browsing, 1 active table, "Say hi", check-ins and Met IRL.
--
-- SAFE BEFORE CUTOVER: new objects only. Safe to re-run.
-- =====================================================================

begin;

create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text not null unique check (stripe_customer_id ~ '^cus_[A-Za-z0-9]+$'),
  stripe_subscription_id text unique check (stripe_subscription_id is null or stripe_subscription_id ~ '^sub_[A-Za-z0-9]+$'),
  status text not null check (status in ('incomplete', 'incomplete_expired', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused')),
  plan text check (plan is null or plan in ('monthly', 'annual')),
  price_id text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.stripe_webhook_events (
  id text primary key check (id ~ '^evt_[A-Za-z0-9]+$'),
  type text not null,
  received_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;
alter table public.stripe_webhook_events enable row level security;

drop policy if exists "Members read their own subscription" on public.subscriptions;
create policy "Members read their own subscription" on public.subscriptions
  for select to authenticated using (user_id = auth.uid());

revoke all on public.subscriptions, public.stripe_webhook_events from anon, authenticated;
grant select on public.subscriptions to authenticated;

create or replace function public.has_local_pass(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.subscriptions
     where user_id = p_user
       and status in ('active', 'trialing')
       and (current_period_end is null or current_period_end > now())
  );
$$;

revoke all on function public.has_local_pass(uuid) from public, anon, authenticated;
grant execute on function public.has_local_pass(uuid) to service_role;

commit;

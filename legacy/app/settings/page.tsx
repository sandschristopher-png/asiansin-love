'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ShieldCheck,
  Lock,
  Bell,
  LogOut,
  ChevronRight,
  HelpCircle,
  Smartphone,
  EyeOff,
  Ghost,
  Loader2,
  Eye,
  MessageCircle, Trash2, AlertTriangle, Mail, FileText, Check, CheckCircle2, RotateCcw } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { hardSignOut } from '@/lib/hardSignOut';
import { PushDeviceRow } from '@/components/PushDeviceRow';
import { AppLanguageRow } from '@/components/i18n/AppLanguageRow';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { localizeError } from '@/lib/i18n/errors';
import { SUPPORT_EMAIL } from '@/lib/support';
import { useActionToast } from '@/components/ActionToast';
import { InstallAppCard } from '@/components/InstallAppCard';
import { HapticsRow } from '@/components/HapticsRow';
import { AlertPrefsRows } from '@/components/AlertPrefsRows';
import { AdminConsoleSettingsRow } from '@/components/admin/AdminPendingChip';
import { HeaderActions } from '@/components/HeaderActions';
import { PlusBadge } from '@/components/ui/PlusBadge';
import { Switch } from '@/components/ui/Switch';
import { isPlusProfile } from '@/lib/plus';
import { getCachedSubscription, setCachedSubscription } from '@/lib/subscriptionStatus';
import { usePlayBilling } from '@/lib/usePlayBilling';

type SettingsKey = 'hide_profile' | 'show_active_status' | 'notify_sparks' | 'notify_messages';


// Module-level cache for instantaneous 0ms paint
let cachedSettingsData: {
  hide_profile: boolean;
  show_active_status: boolean;
  notify_sparks: boolean;
  notify_messages: boolean;
  notify_visits: boolean;
} | null = null;

const SettingRow = ({
  icon,
  title,
  subtitle,
  on,
  onClick,
}: {
  icon: React.ReactNode;
  title: React.ReactNode;
  subtitle: string;
  on: boolean;
  onClick: () => void;
}) => (
  <div className="flex items-center justify-between p-3 rounded-2xl hover:bg-[#EAE9F2]/40 transition">
    <div className="flex items-center gap-3 pr-4">
      <div className="w-8 h-8 rounded-xl bg-white text-[#413B5E]/85 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <div className="text-xs font-semibold text-[#413B5E]">{title}</div>
        <p className="text-[11px] text-[#413B5E]/75">{subtitle}</p>
      </div>
    </div>
    {/* Optimistic: flips at once, saves in the background, rolls back only on failure. */}
    <Switch on={on} onClick={onClick} label={typeof title === 'string' ? title : undefined} />
  </div>
);

export default function SettingsHubPage() {
  const router = useRouter();
  const { t } = useLocale();
  const showActionToast = useActionToast();
  const [loading, setLoading] = useState(() => !cachedSettingsData);
  const [loggingOut, setLoggingOut] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // Plus status: null until known (cached from an earlier page in this tab when available), so
  // Plus members never see a "Plus ·" upsell or a missing billing row while it loads.
  const [isSubscribed, setIsSubscribed] = useState<boolean | null>(() => getCachedSubscription());
  const isPlus = isSubscribed === true;
  // Android app only: Restore Purchases brings Plus back from Google Play (after a reinstall or on a new phone).
  const billing = usePlayBilling(() => setIsSubscribed(true));
  const billingNotice = billing.notice;
  useEffect(() => {
    if (billingNotice) showActionToast(billingNotice, 'info');
  }, [billingNotice, showActionToast]);
  // Ghost Mode (Plus): browse without leaving a footprint. Read on its own so a database without
  // the ghost_mode column (20261114_privacy_features.sql) still loads the other settings.
  const [ghostMode, setGhostMode] = useState(false);
  const [settings, setSettings] = useState(() => cachedSettingsData || {
    hide_profile: false,
    show_active_status: true,
    notify_sparks: true,
    notify_messages: true,
    notify_visits: true,
  });

  useEffect(() => {
    async function loadSettings() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('hide_profile, show_active_status, notify_sparks, notify_messages, notification_prefs')
        .eq('id', user.id)
        .maybeSingle();

      // Plus members get a billing-support row (see the isPlus block below).
      supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle()
        .then(({ data: plus }) => {
          const hasPlus = isPlusProfile(plus);
          setIsSubscribed(hasPlus);
          setCachedSubscription(hasPlus);
          setGhostMode(plus?.ghost_mode === true);
        });

      if (error) {
        // Column(s) missing — remind to run the migration
        setErrorMsg(t('errors.loadFailed'));
      } else if (data) {
        const loadedSettings = {
            hide_profile: Boolean(data.hide_profile),
            show_active_status: data.show_active_status ?? true,
            notify_sparks: data.notify_sparks ?? true,
            notify_messages: data.notify_messages ?? true,
            // Profile visits sit in the notification_prefs map (the key push and /api/notifications read).
            notify_visits: (data.notification_prefs as Record<string, unknown> | null)?.visits !== false,
          };
          cachedSettingsData = loadedSettings;
          setSettings(loadedSettings);
      }
      setLoading(false);
    }
    loadSettings();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- loads once; the translator is stable and must not re-run the load
  }, [router]);

  const handleToggle = async (key: SettingsKey) => {
    const nextVal = !settings[key];
    // Private Mode is free for every member: no gender or Plus check here or in the database.
    setSettings((prev) => ({ ...prev, [key]: nextVal }));
    setErrorMsg(null);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    // Read the saved value back: a database rule that quietly keeps the old value must not read as saved.
    const { data: saved, error } = await supabase
      .from('profiles')
      .update({ [key]: nextVal })
      .eq('id', user.id)
      .select(key)
      .maybeSingle();
    const savedValue = (saved as Record<string, unknown> | null)?.[key];

    if (error || (saved && savedValue !== nextVal)) {
      // Roll back the optimistic flip so UI matches reality
      setSettings((prev) => ({ ...prev, [key]: !nextVal }));
      setErrorMsg(t('errors.saveFailed'));
      return;
    }
    if (key === 'hide_profile') {
      showActionToast(t(nextVal ? 'settings.privateOn' : 'settings.privateOff'), 'check');
    }
  };

  /**
   * Profile visits are stored as notification_prefs.visits, the key lib/pushSender.ts and /api/notifications read,
   * so this one switch covers push and in-app alerts. The other keys in the map are kept as they are.
   */
  const handleVisitsToggle = async () => {
    const nextVal = !settings.notify_visits;
    setSettings((prev) => ({ ...prev, notify_visits: nextVal }));
    setErrorMsg(null);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    const { data: current } = await supabase.from('profiles').select('notification_prefs').eq('id', user.id).maybeSingle();
    const prefs = { ...((current?.notification_prefs as Record<string, unknown> | null) ?? {}), visits: nextVal };
    const { data: saved, error } = await supabase
      .from('profiles')
      .update({ notification_prefs: prefs })
      .eq('id', user.id)
      .select('notification_prefs')
      .maybeSingle();
    const savedVisits = ((saved?.notification_prefs as Record<string, unknown> | null) ?? {}).visits;

    if (error || (saved && savedVisits !== nextVal)) {
      setSettings((prev) => ({ ...prev, notify_visits: !nextVal }));
      setErrorMsg(t('errors.saveFailed'));
    }
  };

  /** Ghost Mode is Plus-only: free members get the upgrade sheet and the switch stays off. */
  const toggleGhostMode = async () => {
    if (isSubscribed === null) return; // status still loading: no upsell to a Plus member
    if (!isPlus) {
      router.push('/plus?feature=ghost');
      return;
    }
    const nextVal = !ghostMode;
    setGhostMode(nextVal);
    setErrorMsg(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }
    const { error } = await supabase.from('profiles').update({ ghost_mode: nextVal }).eq('id', user.id);
    if (error) {
      setGhostMode(!nextVal);
      setErrorMsg(t('errors.saveFailed'));
    }
  };


  const handleLogout = async () => {
    setLoggingOut(true);
    await hardSignOut();
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- hard reload on purpose after sign-out, so no signed-in state survives
    window.location.href = '/';
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      const res = await fetch('/api/account/delete', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || data.error) {
        setDeleteError(localizeError({ status: res.status, code: data.code, message: data.error }, t, 'settings.deleteFailed'));
        setDeletingAccount(false);
        return;
      }
      await hardSignOut();
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- hard reload on purpose after account deletion, so no signed-in state survives
      window.location.href = '/';
    } catch {
      setDeleteError(t('errors.network'));
      setDeletingAccount(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#726E97]" />
      </div>
    );
  }

  return (
    <div className="relative flex-1 w-full bg-white text-[#413B5E] font-sans min-h-screen">
      {/* Sticky Header */}
      {/* Same h-14 / px-4 frame as components/Navbar, so the shared cluster sits at the same spot */}
      <header className="h-14 flex items-center justify-between gap-3 px-4 bg-white/95 backdrop-blur-md border-b border-[#D0CDE1] sticky top-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => router.push('/profile')}
          className="w-8 h-8 rounded-full flex items-center justify-center text-[#413B5E]/85 hover:text-[#413B5E] hover:bg-[#EAE9F2]/70 transition cursor-pointer"
          aria-label={t('settings.back')}
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-sm font-semibold text-[#413B5E] tracking-tight">
          {t('settings.title')}
        </h1>
        </div>
        <HeaderActions />
      </header>

      <main className="max-w-md mx-auto px-4 pt-5 space-y-4 pb-[calc(8rem+env(safe-area-inset-bottom,0px))]">

        {/* Plus entry point, first thing in Settings. Nothing renders until the status is known, so a
            Plus member never sees the upsell flash by. */}
        {isSubscribed === false && (
          <section className="rounded-3xl bg-[#FAF9FC] border border-[#726E97]/25 p-4 shadow-2xs">
            <PlusBadge />
            <p className="mt-2 text-lg font-semibold leading-[1.2] text-[#413B5E]">{t('plus.page.headline')}</p>
            <ul className="mt-3 space-y-2">
              {(['plus.page.banner1', 'plus.page.banner2', 'plus.page.banner3', 'plus.page.banner4'] as const).map((key) => (
                <li key={key} className="flex items-start gap-2.5 text-xs font-medium leading-snug text-[#413B5E]">
                  <span className="mt-px w-4 h-4 shrink-0 rounded-full bg-[#726E97]/15 text-[#726E97] flex items-center justify-center">
                    <Check className="w-3 h-3" strokeWidth={3} aria-hidden />
                  </span>
                  {t(key)}
                </li>
              ))}
            </ul>
            <Link
              href="/plus"
              className="mt-4 w-full h-11 rounded-full bg-[#726E97] hover:bg-[#524E75] text-white text-sm font-medium transition-colors active:scale-[0.99] flex items-center justify-center"
            >
              {t('plus.upgrade')}
            </Link>
          </section>
        )}
        {isSubscribed === true && (
          <Link
            href="/plus"
            className="flex items-center justify-between gap-3 rounded-3xl bg-[#FAF9FC] border border-[#726E97]/25 p-4 shadow-2xs hover:bg-[#EAE9F2]/40 transition-colors"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="w-9 h-9 shrink-0 rounded-full bg-[#726E97]/15 text-[#726E97] flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-semibold leading-snug text-[#413B5E]">
                  {t('settings.plusActiveTitle')}
                </p>
                <p className="text-[11px] leading-snug text-[#413B5E]/75">{t('settings.plusActiveSub')}</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 shrink-0 text-slate-600" />
          </Link>
        )}

        {errorMsg && (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-700">
            {errorMsg}
          </div>
        )}

        {/* App language: menus and buttons (not the languages spoken on the profile) */}
        <div className="rounded-3xl bg-white border border-[#D0CDE1] p-2 shadow-2xs">
          <AppLanguageRow />
        </div>

        {/* CARD 1: ACCOUNT & TRUST */}
        <div className="rounded-3xl bg-white border border-[#D0CDE1] p-2 shadow-2xs space-y-1">
          <div className="px-3 pt-2 pb-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#726E97]">
              {t('settings.accountTrust')}
            </span>
          </div>

          <Link
            href="/verify"
            className="flex items-center justify-between p-3 rounded-2xl hover:bg-[#EAE9F2]/40 transition cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#413B5E]">{t('settings.identityVerification')}</p>
                <p className="text-[11px] text-[#413B5E]/75">{t('settings.identityVerificationSub')}</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-600" />
          </Link>

          <Link
            href="/profile/reputation"
            className="flex items-center justify-between p-3 rounded-2xl hover:bg-[#EAE9F2]/40 transition cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#EAE9F2]/60 text-[#726E97] flex items-center justify-center">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#413B5E]">{t('settings.reputation')}</p>
                <p className="text-[11px] text-[#413B5E]/75">{t('settings.reputationSub')}</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-600" />
          </Link>
        </div>

        {/* CARD 2: PRIVACY & DISCRETION */}
        <div className="rounded-3xl bg-white border border-[#D0CDE1] p-2 shadow-2xs space-y-1">
          <div className="px-3 pt-2 pb-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#726E97]">
              {t('settings.privacyDiscretion')}
            </span>
          </div>

          <SettingRow
            icon={<EyeOff className="w-4 h-4" />}
            title={t('settings.privateMode')}
            subtitle={t('settings.privateModeSub')}
            on={settings.hide_profile}
            onClick={() => handleToggle('hide_profile')}
          />

          <SettingRow
            icon={<Ghost className="w-4 h-4" />}
            title={
              <span className="inline-flex items-center gap-1.5">
                {t('settings.ghostMode')}
                <PlusBadge />
              </span>
            }
            subtitle={t('settings.ghostModeSub')}
            on={isPlus && ghostMode}
            onClick={toggleGhostMode}
          />

          <SettingRow
            icon={<Smartphone className="w-4 h-4" />}
            title={t('settings.activeStatus')}
            subtitle={t('settings.activeStatusSub')}
            on={settings.show_active_status}
            onClick={() => handleToggle('show_active_status')}
          />
        </div>

        {/* CARD 3: NOTIFICATIONS */}
        <div className="rounded-3xl bg-white border border-[#D0CDE1] p-2 shadow-2xs space-y-1">
          <div className="px-3 pt-2 pb-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#726E97]">
              {t('settings.notifications')}
            </span>
          </div>

          <SettingRow
            icon={<Bell className="w-4 h-4" />}
            title={t('settings.newSparks')}
            subtitle={t('settings.newSparksSub')}
            on={settings.notify_sparks}
            onClick={() => handleToggle('notify_sparks')}
          />

          <SettingRow
            icon={<MessageCircle className="w-4 h-4" />}
            title={t('settings.chatMessages')}
            subtitle={t('settings.chatMessagesSub')}
            on={settings.notify_messages}
            onClick={() => handleToggle('notify_messages')}
          />

          <SettingRow
            icon={<Eye className="w-4 h-4" />}
            title={t('settings.profileVisits')}
            subtitle={t('settings.profileVisitsSub')}
            on={settings.notify_visits}
            onClick={() => void handleVisitsToggle()}
          />

          <InstallAppCard variant="settings" />
          <PushDeviceRow />
          <AlertPrefsRows />
          <HapticsRow />
        </div>

        {/* Staff only: Admin Console with the pending-queue chip (renders nothing for members) */}
        <AdminConsoleSettingsRow label={t('settings.adminConsole')} sub={t('settings.adminConsoleSub')} />

        {/* CARD 4: SAFETY & SUPPORT */}
        <div className="rounded-3xl bg-white border border-[#D0CDE1] p-2 shadow-2xs space-y-1">
          <div className="px-3 pt-2 pb-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#726E97]">
              {t('settings.safetySupport')}
            </span>
          </div>

          <Link
            href="/standards"
            className="flex items-center justify-between p-3 rounded-2xl hover:bg-[#EAE9F2]/40 transition cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white text-[#413B5E]/85 flex items-center justify-center">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#413B5E]">{t('settings.guidelines')}</p>
                <p className="text-[11px] text-[#413B5E]/75">{t('settings.guidelinesSub')}</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-600" />
          </Link>

          {[
            { href: '/safety', title: t('settings.safetyGuide'), subtitle: t('settings.safetyGuideSub') },
            { href: '/terms', title: t('settings.terms'), subtitle: t('settings.termsSub') },
            { href: '/privacy', title: t('settings.privacyPolicy'), subtitle: t('settings.privacyPolicySub') },
          ].map((row) => (
            <Link
              key={row.href}
              href={row.href}
              className="flex items-center justify-between p-3 rounded-2xl hover:bg-[#EAE9F2]/40 transition cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-white text-[#413B5E]/85 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#413B5E]">{row.title}</p>
                  <p className="text-[11px] text-[#413B5E]/75">{row.subtitle}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </Link>
          ))}
        </div>

        {/* Restore Purchases: the Android app only (the website sells nothing). */}
        {billing.native && (
          <div className="rounded-3xl bg-white border border-[#D0CDE1] p-2 shadow-2xs">
            <button
              type="button"
              onClick={() => void billing.restore()}
              disabled={billing.busy !== null}
              className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-[#EAE9F2]/40 transition cursor-pointer text-left disabled:opacity-60"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#EAE9F2]/60 text-[#726E97] flex items-center justify-center">
                  {billing.busy === 'restore' ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#413B5E]">{t('billing.restore')}</p>
                  <p className="text-[11px] text-[#413B5E]/75">{t('billing.restoreSub')}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        )}

        {/* Plus billing: cancellations and billing questions go to support. */}
        {isPlus && (
          <div className="rounded-3xl bg-white border border-[#D0CDE1] p-2 shadow-2xs">
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-[#EAE9F2]/40 transition cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#EAE9F2]/60 text-[#726E97] flex items-center justify-center">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#413B5E]">{t('settings.billingSupportTitle')}</p>
                  <p className="text-[11px] text-[#413B5E]/75">{t('settings.billingSupportSub', { email: SUPPORT_EMAIL })}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </a>
          </div>
        )}

        {/* CARD 5: ACCOUNT LIFECYCLE */}
        <div className="rounded-3xl bg-white border border-[#D0CDE1] p-2 shadow-2xs space-y-1">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-[#EAE9F2]/40 transition cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                <LogOut className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#413B5E]">{t('settings.logOut')}</p>
                <p className="text-[11px] text-[#413B5E]/75">{t('settings.logOutSub')}</p>
              </div>
            </div>
            {loggingOut && <Loader2 className="w-4 h-4 animate-spin text-[#726E97]" />}
          </button>

          <div className="my-1 border-t border-[#D0CDE1]" />

          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setDeleteConfirmText('');
              setShowDeleteModal(true);
            }}
            className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-red-50/60 transition cursor-pointer text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center group-hover:bg-red-100 transition">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-red-600">{t('settings.deleteAccount')}</p>
                <p className="text-[11px] text-[#413B5E]/75">{t('settings.deleteAccountSub')}</p>
              </div>
            </div>
          </button>
        </div>

  {/* Account Deletion Confirmation Modal */}
        {showDeleteModal && (
          <div
            className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/60"
            onClick={() => !deletingAccount && setShowDeleteModal(false)}
          >
            <div
              className="relative w-full max-w-[340px] bg-white rounded-3xl border border-[#D0CDE1]/60 shadow-2xl p-5 text-[#413B5E] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-10 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-3">
                <AlertTriangle className="w-5 h-5" />
              </div>

              <h2 className="text-base font-semibold text-[#413B5E]">{t('settings.deleteTitle')}</h2>
              <p className="text-xs text-[#413B5E]/75 mt-1.5 leading-relaxed">
                {t('settings.deleteBody')}
              </p>

              {deleteError && (
                <div className="mt-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-[11px] font-medium leading-tight">
                  {deleteError}
                </div>
              )}

              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder={t('settings.deleteType', { word: 'DELETE' })}
                disabled={deletingAccount}
                autoComplete="off"
                spellCheck={false}
                className="w-full mt-4 px-3 py-2.5 rounded-xl border border-[#D0CDE1] bg-white text-xs text-[#413B5E] placeholder:text-[#413B5E]/55 focus:outline-none focus:border-[#726E97] transition"
              />

              <div className="mt-4 space-y-2">
                <button
                  type="button"
                  disabled={deletingAccount || deleteConfirmText !== 'DELETE'}
                  onClick={handleDeleteAccount}
                  className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 active:bg-red-800 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium text-xs tracking-wide shadow-sm transition active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
                >
                  {deletingAccount ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t('settings.deleting')}</span>
                    </>
                  ) : (
                    <span>{t('settings.deleteConfirm')}</span>
                  )}
                </button>

                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => setShowDeleteModal(false)}
                  className="w-full py-2.5 rounded-xl bg-white hover:bg-[#EAE9F2]/60 text-[#413B5E]/75 hover:text-[#413B5E] font-medium text-xs transition cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
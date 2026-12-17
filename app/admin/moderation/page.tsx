'use client';

import { errMsg, errField } from '@/lib/errors';
import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  AlertTriangle,
  User,
  Clock,
  ChevronRight,
  Loader2,
  X
} from 'lucide-react';
import { REPUTATION_RULES } from '@/lib/reputation';
import { ReputationBadge } from '@/components/ReputationBadge';
import { ThemedSelect } from '@/components/ui/ThemedSelect';
import { IpRiskFlags } from '@/components/admin/IpRiskFlags';

interface ModeratedMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_quarantined: boolean;
  created_at: string;
  sender?: {
    id?: string;
    username?: string;
    reputation_score?: number;
  };
  receiver?: {
    id?: string;
    username?: string;
  };
}

export default function AdminModerationPage() {
  const [messages, setMessages] = useState<ModeratedMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMessage, setActiveMessage] = useState<ModeratedMessage | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [penaltyPoints, setPenaltyPoints] = useState<number>(REPUTATION_RULES.quarantineConfirmed);
  const [reviewNotes, setReviewNotes] = useState('');
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // A stalled request must never leave the spinner up: abort after 15 s and show Retry.
  const fetchQuarantinedMessages = useCallback(async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/admin/moderation', { cache: 'no-store', signal: controller.signal });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Failed to load queue (Status: ${res.status})`);
      }
      setMessages(Array.isArray(data.messages) ? data.messages : []);
    } catch (err) {
      setError(errField(err, 'name') === 'AbortError' ? 'The queue took too long to load.' : errMsg(err) || 'Unable to fetch moderation queue.');
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch on mount; the loader owns the state it sets
    fetchQuarantinedMessages();
  }, [fetchQuarantinedMessages]);

  const handleAction = async (action: 'release' | 'confirm') => {
    if (!activeMessage) return;

    try {
      setActionLoading(true);
      setActionFeedback(null);

      const res = await fetch('/api/admin/moderation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          messageId: activeMessage.id,
          notes: reviewNotes.trim() || undefined,
          penaltyPoints: action === 'confirm' ? penaltyPoints : 0,
        }),
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.error || `Failed to ${action} message`);
      }

      setActionFeedback({
        type: 'success',
        text: action === 'release' 
          ? 'Quarantine lifted. Message delivered to conversation stream.'
          : `Violation confirmed. Sender docked ${penaltyPoints} points.`,
      });

      setMessages((prev) => prev.filter((m) => m.id !== activeMessage.id));
      setActiveMessage(null);
      setReviewNotes('');
    } catch (err) {
      setActionFeedback({
        type: 'error',
        text: errMsg(err) || 'Action failed to execute.',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const filteredMessages = messages.filter((m) => {
    const q = searchQuery.toLowerCase();
    const senderName = m.sender?.username || m.sender_id;
    return (
      m.content.toLowerCase().includes(q) ||
      senderName.toLowerCase().includes(q) ||
      m.id.toLowerCase().includes(q)
    );
  });

  const getReputationBadge = (score?: number) => <ReputationBadge score={score ?? 100} />;

  return (
    <div className="text-[#192325]">
      {/* Inside the Admin Console's mobile frame (app/admin/layout.tsx) */}
      <div className="space-y-4">
        <header className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-white border border-danger rounded-[8px] text-danger">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-[#192325]">Messages</h1>
                <p className="text-xs text-[#192325]/75">Review quarantined safety incidents</p>
              </div>
            </div>

            <button
              onClick={() => fetchQuarantinedMessages()}
              disabled={loading}
              className="p-2.5 rounded-[8px] bg-white border border-[#DDE4E4] hover:bg-[#EEF5F5]/70 text-[#192325] transition disabled:opacity-50"
              aria-label="Refresh queue"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>


          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input
              type="text"
              placeholder="Filter by keyword or username..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-4 bg-white border border-[#DDE4E4] rounded-[8px] text-sm placeholder:text-[#192325]/55 focus:outline-none focus:border-[#566669] text-[#192325]"
            />
          </div>
        </header>

        {/* Global Feedback Alert */}
        {actionFeedback && (
          <div
            className={`p-3.5 rounded-[8px] border flex items-center justify-between text-xs transition-all ${
 actionFeedback.type === 'success'
 ? 'bg-accent-tint border-accent text-accent-strong'
 : 'bg-white border-danger text-danger'
 }`}
          >
            <div className="flex items-center gap-2.5">
              {actionFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              )}
              <span>{actionFeedback.text}</span>
            </div>
            <button
              onClick={() => setActionFeedback(null)}
              className="underline text-[#192325]/75 hover:text-[#192325] ml-3"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Status / Message List */}
        {loading ? (
          <div className="p-12 text-center text-[#192325]/75 flex flex-col items-center gap-3 bg-white rounded-[8px] border border-[#DDE4E4]">
            <Loader2 className="w-7 h-7 animate-spin text-[#566669]" />
            <p className="text-xs">Loading pending items...</p>
          </div>
        ) : error ? (
          <div className="p-6 bg-white border border-danger rounded-[8px] text-center text-danger space-y-2">
            <AlertTriangle className="w-5 h-5 mx-auto" />
            <p className="text-xs font-medium">{error}</p>
            <button
              onClick={() => fetchQuarantinedMessages()}
              className="text-xs text-danger underline"
            >
              Retry
            </button>
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="p-12 text-center text-[#192325]/75 bg-white rounded-[8px] border border-[#DDE4E4] space-y-2">
            <CheckCircle2 className="w-9 h-9 text-accent-live mx-auto" />
            <p className="text-sm font-semibold text-[#192325]">All Clean</p>
            <p className="text-xs text-muted">No quarantined messages need review right now.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredMessages.map((msg) => {
              const senderLabel = msg.sender?.username || `Member ${msg.sender_id.slice(0, 8)}`;
              
              return (
                <div
                  key={msg.id}
                  onClick={() => {
                    setActiveMessage(msg);
                    setActionFeedback(null);
                  }}
                  role="button"
                  tabIndex={0}
                  className="w-full text-left p-4 rounded-[8px] border bg-white border-[#DDE4E4] active:scale-[0.99] hover:border-[#DDE4E4] transition cursor-pointer space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-[#192325]/75" />
                      <span className="font-medium text-[#192325] truncate max-w-[140px]">
                        {senderLabel}
                      </span>
                      {getReputationBadge(msg.sender?.reputation_score)}
                    </div>
                    <span className="text-[11px] text-muted flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  {/* Flagged Content Preview */}
                  <p className="text-sm text-[#192325] bg-white p-3 rounded-[8px] border border-[#DDE4E4] break-words line-clamp-3">
                    &ldquo;{msg.content}&rdquo;
                  </p>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <span className="text-danger text-[11px] font-medium flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Quarantined
                    </span>
                    <span className="text-[#192325]/75 font-medium flex items-center gap-1 text-[11px]">
                      Review & Actions <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Mobile-First Bottom Sheet / Centered Modal */}
      {activeMessage && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center" role="dialog" aria-modal="true" aria-label="Review message">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-[#192325]/40 backdrop-blur-sm transition-opacity"
            onClick={() => setActiveMessage(null)}
          />

          {/* Drawer Body */}
          <div className="relative w-full max-w-[480px] mx-auto bg-white border-t border-[#DDE4E4] rounded-t-[8px] max-h-[85dvh] overflow-y-auto p-5 space-y-5 z-10 animate-in slide-in-from-bottom duration-200">
            {/* Sheet Grab Handle on Mobile */}
            <div className="w-10 h-1 bg-[#EEF5F5]/60 rounded-[6px] mx-auto" />

            <div className="flex items-center justify-between pb-2 border-b border-[#DDE4E4]">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-danger" />
                <h3 className="text-base font-semibold text-[#192325]">Review Message</h3>
              </div>
              <button
                onClick={() => setActiveMessage(null)}
                aria-label="Close"
                className="p-1.5 rounded-[6px] text-[#192325]/75 hover:text-[#192325] hover:bg-[#EEF5F5]/70 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sender Metadata Bar */}
            <div className="bg-white p-3.5 rounded-[8px] border border-[#DDE4E4] text-xs space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[#192325]/75">Sender:</span>
                <span className="font-semibold text-[#192325]">
                  {activeMessage.sender?.username || activeMessage.sender_id.slice(0, 12)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#192325]/75">Reputation:</span>
                <div>{getReputationBadge(activeMessage.sender?.reputation_score)}</div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#192325]/75">Timestamp:</span>
                <span className="text-[#192325]">{new Date(activeMessage.created_at).toLocaleString()}</span>
              </div>
            </div>

            {/* Flagged Message Box */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-[#192325]/75 uppercase tracking-wider">
                Quarantined Content
              </label>
              <div className="p-3.5 bg-white border border-danger rounded-[8px] text-danger text-sm break-words select-all">
                {activeMessage.content}
              </div>
            </div>

            {/* Penalty Setting */}
            <div className="space-y-3 pt-2 border-t border-[#DDE4E4]">
              <div>
                <label className="text-xs font-semibold text-[#192325] block mb-1">
                  Penalty Points (if confirming violation)
                </label>
                <ThemedSelect<number>
                  ariaLabel="Penalty points"
                  value={penaltyPoints}
                  onChange={setPenaltyPoints}
                  options={[
                    { value: 0, label: '0 pts (No deduction)' },
                    { value: 10, label: '-10 pts (Minor caution)' },
                    { value: 25, label: '-25 pts (Off-platform contact/solicitation)' },
                    { value: 50, label: '-50 pts (Severe scam/wire request)' },
                    { value: 100, label: '-100 pts (Immediate account freeze)' },
                  ]}
                  menuClassName="w-full"
                  className="bg-white border border-[#DDE4E4] rounded-[8px] px-3 py-2.5 text-xs text-[#192325] focus:outline-none focus-visible:border-[#566669]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#192325] block mb-1">
                  Review Notes (Optional)
                </label>
                <textarea
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Reason for releasing or confirming..."
                  rows={2}
                  className="w-full bg-white border border-[#DDE4E4] rounded-[8px] p-2.5 text-xs text-[#192325] placeholder:text-[#192325]/55 focus:outline-none focus:border-[#566669] resize-none"
                />
              </div>
            </div>

            {/* Large Mobile-Friendly Actions */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => handleAction('release')}
                disabled={actionLoading}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-[8px] bg-accent-strong hover:bg-[#284F5D] text-white text-xs font-medium transition disabled:opacity-50 min-h-[46px]"
              >
                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                Release
              </button>

              <button
                onClick={() => handleAction('confirm')}
                disabled={actionLoading}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-[8px] bg-danger hover:bg-[#A02F25] text-white text-xs font-medium transition disabled:opacity-50 min-h-[46px]"
              >
                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      <IpRiskFlags />
    </div>
  );
}

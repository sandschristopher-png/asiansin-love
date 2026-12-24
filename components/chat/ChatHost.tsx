'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { useNotices } from '@/components/notifications/NoticeList';
import { useOpenChat } from '@/lib/client/chat';

const ChatPill = dynamic(() => import('./ChatPill').then((x) => x.ChatPill), { ssr: false });
const ChatDrawer = dynamic(() => import('./ChatDrawer').then((x) => x.ChatDrawer), { ssr: false });

/**
 * The chat pill and its sheet, in the root layout so they work over any page. Nothing is rendered or downloaded for
 * visitors, or for members without an active confirmed meetup (lib/pass/chats.ts decides, on the server).
 */
export function ChatHost() {
  const { chats } = useNotices();
  const passId = useOpenChat();
  const [used, setUsed] = useState(false);
  if (passId && !used) setUsed(true);
  return (
    <>
      {chats.length > 0 && <ChatPill chats={chats} hidden={passId !== null} />}
      {used && <ChatDrawer passId={passId} />}
    </>
  );
}

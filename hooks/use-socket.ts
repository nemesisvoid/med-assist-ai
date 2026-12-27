'use client';

/**
 * useSocket hook — real-time messaging for a single conversation.
 *
 * Usage:
 *   const { messages, sendMessage, sendTyping, isTyping, partnerOnline, isConnected }
 *     = useSocket({ userId, conversationId, receiverId, initialMessages });
 */

import { useEffect, useRef, useState, useCallback, useSyncExternalStore } from 'react';
import { getSocket, isSocketConnected } from '@/lib/socket-client';
import type { AttachmentInfo } from '@/lib/attachments';
import { deleteMessage as deleteMessageAction } from '@/actions/message.action';

// ─── Types ─────────────────────────────────────────────────────────────────────

export type SocketMessage = {
  id: string;
  conversationId: string;
  appointmentId?: string | null;
  /** Appointment details — present on DB-loaded messages; used for group separators */
  appointment?: {
    id: string;
    status: string;
    appointmentType: string;
    scheduledAt: string;
  } | null;
  senderId: string;
  receiverId: string;
  content: string | null;
  createdAt: string | Date;
  isRead: boolean;
  messageStatus?: string;
  attachments?: AttachmentInfo[];
  /** Set when the sender deleted the message; content and files are gone. */
  deletedAt?: string | null;
};

type UseSocketOptions = {
  /** The currently logged-in user's ID */
  userId: string;
  /** The active conversation ID — null when no conversation selected */
  conversationId: string | null;
  /** The other participant's user ID (used for presence checks) */
  receiverId?: string | null;
  /** Messages fetched server-side to pre-populate the chat */
  initialMessages?: SocketMessage[];
};

type UseSocketReturn = {
  messages: SocketMessage[];
  isConnected: boolean;
  /** The other participant is typing */
  isTyping: boolean;
  /** The other participant is currently online */
  partnerOnline: boolean;
  sendMessage: (content: string, attachment?: AttachmentInfo) => void;
  sendTyping: (isCurrentlyTyping: boolean) => void;
  /** Deletes the user's own recent message. Returns an error message, or null on success. */
  deleteMessage: (messageId: string) => Promise<string | null>;
};

const asDeleted = (m: SocketMessage): SocketMessage => ({ ...m, content: null, attachments: [], deletedAt: m.deletedAt ?? new Date().toISOString() });

// ─── Hook ──────────────────────────────────────────────────────────────────────

export function useSocket({
  userId,
  conversationId,
  receiverId,
  initialMessages = [],
}: UseSocketOptions): UseSocketReturn {
  const [messages, setMessages] = useState<SocketMessage[]>(initialMessages);
  const [isTyping, setIsTyping] = useState(false);
  const [partnerOnline, setPartnerOnline] = useState(false);

  // Ref so event handlers always see the current conversationId without stale closure
  const conversationRef = useRef<string | null>(conversationId);
  const typingClearRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Connection state ─────────────────────────────────────────────────────────
  const subscribeToConnection = useCallback(
    (onChange: () => void) => {
      if (!userId) return () => {};
      const socket = getSocket(userId);
      socket.on('connect', onChange);
      socket.on('disconnect', onChange);
      return () => {
        socket.off('connect', onChange);
        socket.off('disconnect', onChange);
      };
    },
    [userId],
  );
  const isConnected = useSyncExternalStore(
    subscribeToConnection,
    () => isSocketConnected(userId),
    () => false,
  );

  // ── Core socket event listeners ──────────────────────────────────────────────
  useEffect(() => {
    if (!userId) return;
    const socket = getSocket(userId);

    /** Append new message — replaces optimistic counterpart or deduplicates by id */
    const onNewMessage = (msg: SocketMessage) => {
      setMessages(prev => {
        // Skip if exact id already present (duplicate from server)
        if (prev.some(m => m.id === msg.id)) return prev;

        // Replace matching optimistic message (same sender, same text, same attachment)
        const attachmentKey = (m: SocketMessage) => m.attachments?.[0]?.id ?? '';
        const optimisticIdx = prev.findIndex(
          m =>
            m.id.startsWith('optimistic-') &&
            m.senderId === msg.senderId &&
            (m.content ?? '') === (msg.content ?? '') &&
            attachmentKey(m) === attachmentKey(msg),
        );
        if (optimisticIdx !== -1) {
          const next = [...prev];
          next[optimisticIdx] = msg;
          return next;
        }

        return [...prev, msg];
      });
    };

    /** Remote party is typing */
    const onTyping = ({ userId: typingUserId, isTyping: typing }: { userId: string; isTyping: boolean }) => {
      if (typingUserId === userId) return; // ignore our own echo
      setIsTyping(typing);

      if (typing) {
        // Auto-clear after 3 s in case the client crashes without sending stop
        if (typingClearRef.current) clearTimeout(typingClearRef.current);
        typingClearRef.current = setTimeout(() => setIsTyping(false), 3000);
      } else {
        if (typingClearRef.current) clearTimeout(typingClearRef.current);
      }
    };

    /** Online/offline status of any user — we only care about our partner */
    const onUserStatus = ({ userId: statusUserId, isOnline }: { userId: string; isOnline: boolean }) => {
      if (statusUserId === receiverId) {
        setPartnerOnline(isOnline);
      }
    };

    /** The other participant (or another tab) deleted a message */
    const onMessageDeleted = ({ messageId }: { messageId: string }) => {
      setMessages(prev => prev.map(m => (m.id === messageId ? asDeleted(m) : m)));
    };

    socket.on('new_message', onNewMessage);
    socket.on('message_deleted', onMessageDeleted);
    socket.on('typing', onTyping);
    socket.on('user_status', onUserStatus);

    return () => {
      socket.off('new_message', onNewMessage);
      socket.off('message_deleted', onMessageDeleted);
      socket.off('typing', onTyping);
      socket.off('user_status', onUserStatus);
    };
  }, [userId, receiverId]);

  // ── Join / leave rooms ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!userId) return;
    const socket = getSocket(userId);

    // Leave the previous room before joining the new one
    if (conversationRef.current && conversationRef.current !== conversationId) {
      socket.emit('leave_conversation', { conversationId: conversationRef.current });
    }

    conversationRef.current = conversationId;

    if (conversationId) {
      socket.emit('join_conversation', { conversationId });

      // Ask for the partner's current online status
      if (receiverId) {
        socket.emit('get_user_status', { targetUserId: receiverId });
      }

      // Mark unread messages as read
      socket.emit('mark_read', { conversationId, readerId: userId });
    }

    return () => {
      if (conversationId) {
        socket.emit('leave_conversation', { conversationId });
      }
    };
  }, [userId, conversationId, receiverId]);

  // ── Sync initial messages when conversation changes ──────────────────────────
  const prevConvRef = useRef<string | null>(null);
  useEffect(() => {
    const conversationSwitched = prevConvRef.current !== conversationId;
    prevConvRef.current = conversationId;

    setMessages(prev => {
      // Always reset on conversation switch
      if (conversationSwitched) return initialMessages;
      // For the same conversation: only update if server gave us MORE messages
      // (avoids overwriting optimistic/real-time messages mid-session)
      if (initialMessages.length > prev.length) return initialMessages;
      return prev;
    });

    if (conversationSwitched) setIsTyping(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, initialMessages.length]);

  // ── Actions ──────────────────────────────────────────────────────────────────

  const sendMessage = useCallback(
    (content: string, attachment?: AttachmentInfo) => {
      if (!conversationId || !receiverId || (!content.trim() && !attachment)) return;
      const socket = getSocket(userId);

      // Optimistic update — sender sees message instantly without waiting for server echo
      const optimisticMsg: SocketMessage = {
        id: `optimistic-${Date.now()}`,
        conversationId,
        senderId: userId,
        receiverId,
        content: content.trim() || null,
        createdAt: new Date().toISOString(),
        isRead: false,
        attachments: attachment ? [attachment] : [],
      };
      setMessages(prev => [...prev, optimisticMsg]);

      // Identity is taken from the authenticated socket on the server, not from this payload.
      socket.emit('send_message', {
        conversationId,
        content: content.trim(),
        attachmentId: attachment?.id,
      });
    },
    [userId, conversationId, receiverId],
  );

  const sendTyping = useCallback(
    (isCurrentlyTyping: boolean) => {
      if (!conversationId) return;
      const socket = getSocket(userId);
      socket.emit('typing', { conversationId, userId, isTyping: isCurrentlyTyping });
    },
    [userId, conversationId],
  );

  const deleteMessage = useCallback(
    async (messageId: string) => {
      const res = await deleteMessageAction(messageId);
      if (!res.success) return res.message;
      setMessages(prev => prev.map(m => (m.id === messageId ? asDeleted(m) : m)));
      // The socket server checks the database before relaying this to the other participant.
      getSocket(userId).emit('message_deleted', { messageId });
      return null;
    },
    [userId],
  );

  return {
    deleteMessage,
    messages,
    isConnected,
    isTyping,
    partnerOnline,
    sendMessage,
    sendTyping,
  };
}

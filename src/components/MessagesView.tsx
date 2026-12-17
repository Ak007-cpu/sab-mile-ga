import { useEffect, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatPKR, formatTimeAgo } from '../i18n/translations';
import {
  sendChatMessage,
  subscribeChatMessages,
  subscribeUserChats,
} from '../services/marketplaceService';
import type { Chat, ChatMessage } from '../types/marketplace';

export function MessagesView() {
  const { authReady, firebaseUser, userProfile, activeChatId, openAuthModal, navigate, notify } = useApp();
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(activeChatId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const uid = firebaseUser?.uid;

  useEffect(() => {
    if (activeChatId) setSelectedChatId(activeChatId);
  }, [activeChatId]);

  useEffect(() => {
    if (!authReady || !uid) {
      setChats([]);
      return;
    }
    const unsub = subscribeUserChats(uid, (list) => {
      const sorted = [...list].sort((a, b) => {
        const aTime = (a.updatedAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        const bTime = (b.updatedAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        return bTime - aTime;
      });
      setChats(sorted);
      if (!selectedChatId && sorted.length > 0) {
        setSelectedChatId(sorted[0].id);
      }
    });
    return unsub;
  }, [authReady, uid, selectedChatId]);

  useEffect(() => {
    if (!authReady || !uid || !selectedChatId) {
      setMessages([]);
      return;
    }
    const unsub = subscribeChatMessages(selectedChatId, (list) => setMessages(list));
    return unsub;
  }, [authReady, uid, selectedChatId]);

  if (!firebaseUser || !userProfile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <MessageSquare className="w-10 h-10 text-emerald-700 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900">Messages</h1>
          <p className="text-sm text-slate-600">Sign in to view and reply to buyer and seller inquiries.</p>
          <button
            type="button"
            onClick={() => openAuthModal('messages')}
            className="px-6 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const activeChat = chats.find((c) => c.id === selectedChatId) || null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || !draft.trim()) return;
    setSending(true);
    try {
      await sendChatMessage(activeChat.id, { uid: firebaseUser.uid, displayName: userProfile.displayName }, draft);
      setDraft('');
    } catch {
      notify('Could not send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Messages</h1>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px]">
        {/* Thread List */}
        <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
          {chats.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No conversations yet. Open any live listing and click &quot;Chat with Seller&quot;.
            </div>
          ) : (
            chats.map((chat) => {
              const otherName = chat.buyerId === uid ? chat.sellerName : chat.buyerName;
              const isSelected = chat.id === selectedChatId;
              return (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => setSelectedChatId(chat.id)}
                  className={`w-full text-left p-4 flex items-start gap-3 transition-colors ${
                    isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  {chat.adImage ? (
                    <img
                      src={chat.adImage}
                      alt={chat.adTitle}
                      className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-slate-100 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">{otherName}</p>
                      <span className="text-[11px] text-slate-400 shrink-0">{formatTimeAgo(chat.updatedAt)}</span>
                    </div>
                    <p className="text-xs font-medium text-emerald-800 truncate">{chat.adTitle}</p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{chat.lastMessage}</p>
                  </div>
                </button>
              );
            })
          )}
        </aside>

        {/* Active Conversation */}
        <section className="md:col-span-8 flex flex-col h-[540px]">
          {activeChat ? (
            <>
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50/60">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {activeChat.buyerId === uid ? activeChat.sellerName : activeChat.buyerName}
                  </p>
                  <p className="text-xs text-slate-600 truncate">
                    {activeChat.adTitle} · <span className="font-semibold tabular-nums">{formatPKR(activeChat.adPrice)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('ad-detail', { adId: activeChat.adId })}
                  className="text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
                >
                  View Ad
                </button>
              </div>

              <div className="flex-1 p-5 overflow-y-auto space-y-3 bg-slate-50/30">
                {messages.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center pt-10">Send a message to start the conversation.</p>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === uid;
                    return (
                      <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm ${
                            isMine
                              ? 'bg-emerald-700 text-white'
                              : 'bg-white border border-slate-200 text-slate-800'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 px-1">{formatTimeAgo(msg.createdAt)}</span>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSend} className="p-3 border-t border-slate-200 bg-white flex items-center gap-2">
                <input
                  type="text"
                  maxLength={1000}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write your message..."
                  className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-sm text-slate-500">
              Select a conversation to view messages.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

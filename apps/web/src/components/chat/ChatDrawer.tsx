import React, { useState, useEffect, useRef } from 'react';
import { X, Send, DollarSign, Calendar, CheckCheck, Sparkles, MessageSquare, ArrowLeft } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { OfferModal } from './OfferModal';
import { MeetupModal } from './MeetupModal';
import { api } from '../../lib/api';
import { socket } from '../../lib/socket';

export interface ChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: any;
  activeChatId?: string;
  recipientUser?: any;
  productContext?: any;
}

export function ChatDrawer({
  isOpen,
  onClose,
  currentUser,
  activeChatId: initialChatId,
  recipientUser: initialRecipient,
  productContext
}: ChatDrawerProps) {
  const [chatsList, setChatsList] = useState<any[]>([]);
  const [chatId, setChatId] = useState<string | undefined>(initialChatId);
  const [recipientUser, setRecipientUser] = useState<any>(initialRecipient);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);

  const [isOfferOpen, setIsOfferOpen] = useState(false);
  const [isMeetupOpen, setIsMeetupOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setRecipientUser(initialRecipient);
  }, [initialRecipient]);

  // Initialize active chat ID or load inbox conversations
  useEffect(() => {
    if (!isOpen) return;
    setAiSummary(null);
    setQuickReplies([]);

    if (initialRecipient || initialChatId) {
      const fallbackId =
        initialChatId ||
        (initialRecipient ? `chat-${currentUser?.id || 'me'}-${initialRecipient.id}` : 'chat-session-active');
      setChatId(fallbackId);

      if (initialRecipient && !initialChatId) {
        api
          .post('/chats/create', { recipientId: initialRecipient.id })
          .then((res) => {
            if (res.data.chat?.id) {
              setChatId(res.data.chat.id);
            }
          })
          .catch(() => {});
      }
    } else {
      setChatId(undefined);
      api
        .get('/chats')
        .then((res) => {
          setChatsList(res.data.chats || []);
        })
        .catch(() => setChatsList([]));
    }
  }, [isOpen, initialRecipient, initialChatId, currentUser?.id]);

  // Connect Socket.io & fetch message history
  useEffect(() => {
    if (!chatId || !isOpen) return;

    setMessages([]);

    const joinActiveRooms = () => {
      if (currentUser?.id) {
        socket.emit('register_user', currentUser.id);
      }
      socket.emit('join_chat', chatId);
      socket.emit('read_messages', { chatId, userId: currentUser?.id });
    };

    const fetchMessages = () => {
      api
        .get(`/chats/messages/${chatId}`)
        .then((res) => {
          if (res.data.messages) {
            setMessages(res.data.messages);
          }
        })
        .catch(() => {});
    };

    socket.connect();
    joinActiveRooms();
    fetchMessages();

    const handleReconnect = () => {
      joinActiveRooms();
      fetchMessages();
    };

    // Keep chat synced across serverless Fluid Compute instances / reconnects
    const syncInterval = setInterval(fetchMessages, 5000);

    api
      .get(`/chats/ai/suggestions/${chatId}`)
      .then((res) => {
        if (Array.isArray(res.data.suggestions)) {
          setQuickReplies(res.data.suggestions.slice(0, 3));
        }
      })
      .catch(() => {});

    const handleNewMessage = (msg: any) => {
      if (msg.chatId && msg.chatId !== chatId) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id || (m._id && m._id === msg._id))) return prev;
        return [...prev, msg];
      });
    };

    const handleTyping = (data: any) => {
      if (data.chatId === chatId && data.userId !== currentUser?.id) {
        setIsTyping(Boolean(data.isTyping));
      }
    };

    socket.on('connect', handleReconnect);
    socket.on('message_received', handleNewMessage);
    socket.on('typing_status', handleTyping);

    return () => {
      clearInterval(syncInterval);
      socket.off('connect', handleReconnect);
      socket.off('message_received', handleNewMessage);
      socket.off('typing_status', handleTyping);
    };
  }, [chatId, isOpen, currentUser?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e?: React.FormEvent, overrideText?: string) => {
    if (e) e.preventDefault();
    const textToSend = (overrideText !== undefined ? overrideText : inputText).trim();
    if (!textToSend) return;

    const targetChatId =
      chatId || (recipientUser ? `chat-${currentUser?.id || 'me'}-${recipientUser.id}` : 'chat-active-session');
    if (!chatId) setChatId(targetChatId);

    if (overrideText === undefined) {
      setInputText('');
    }
    socket.emit('typing', { chatId: targetChatId, userId: currentUser?.id, isTyping: false });

    const optimisticMsg = {
      id: `msg-${Date.now()}`,
      chatId: targetChatId,
      senderId: currentUser?.id || 'usr-me',
      sender: {
        id: currentUser?.id || 'usr-me',
        name: currentUser?.name || 'You',
        avatar: currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
      },
      text: textToSend,
      createdAt: new Date().toISOString()
    };

    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      socket.emit('send_message', optimisticMsg);
      const { data } = await api.post('/chats/send', {
        chatId: targetChatId,
        text: textToSend
      });

      if (data.message) {
        setMessages((prev) => prev.map((m) => (m.id === optimisticMsg.id ? data.message : m)));
      }
    } catch (err) {
      console.error('Send message error:', err);
    }
  };

  const handleSendOffer = (amount: number, note?: string) => {
    const offerMsg = `💰 PRICE OFFER PROPOSED: ₹${amount.toLocaleString('en-IN')}${note ? `\nNote: ${note}` : ''}`;
    handleSendMessage(undefined, offerMsg);
  };

  const handleSendMeetup = (location: string, time: string) => {
    const meetupMsg = `📍 ON-CAMPUS MEETUP PROPOSED:\nLocation: ${location}\nTime: ${time}`;
    handleSendMessage(undefined, meetupMsg);
  };

  const handleSummarize = async () => {
    if (!chatId) return;
    setIsSummarizing(true);
    try {
      const { data } = await api.get(`/chats/ai/summary/${chatId}`);
      if (data.summary) setAiSummary(data.summary);
    } catch {
      setAiSummary('Unable to summarize conversation right now.');
    } finally {
      setIsSummarizing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#0C0D10]/80 backdrop-blur-md flex justify-end">
      <div className="w-full max-w-md bg-[#14161C] border-l border-[#262934] flex flex-col h-full shadow-2xl">
        {/* Chat Drawer Header */}
        <div className="p-4 bg-[#14161C] border-b border-[#262934] flex items-center justify-between">
          {!chatId ? (
            <div className="flex items-center gap-2.5">
              <MessageSquare className="w-5 h-5 text-[#D4FF00]" />
              <div>
                <h3 className="font-display text-sm font-bold text-[#FAFAF9]">Messages Inbox</h3>
                <span className="text-[10px] text-[#8E95A5]">Direct campus buyer & seller threads</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              {!initialRecipient && (
                <button
                  onClick={() => {
                    setChatId(undefined);
                    setRecipientUser(undefined);
                  }}
                  className="p-1.5 rounded-lg text-[#8E95A5] hover:text-[#FAFAF9] hover:bg-[#1C1E26]"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <Avatar name={recipientUser?.name || 'Campus Student'} src={recipientUser?.avatar} isVerified={true} size="sm" />
              <div>
                <h3 className="font-display text-sm font-bold text-[#FAFAF9] flex items-center gap-1">
                  {recipientUser?.name || 'Verified Student'}
                </h3>
                <span className="text-[10px] text-[#D4FF00] font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D4FF00] animate-pulse" /> Online
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {chatId && (
              <button
                type="button"
                onClick={handleSummarize}
                disabled={isSummarizing}
                title="AI Chat Summary"
                className="px-2 py-1 rounded-lg bg-[#1C1E26] hover:bg-[#262934] border border-[#262934] text-[10px] font-semibold text-[#D4FF00] flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                {isSummarizing ? 'Summarizing...' : 'Summary'}
              </button>
            )}
            <button onClick={onClose} className="p-1.5 rounded-lg text-[#8E95A5] hover:text-[#FAFAF9]">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Inbox List Mode when no chat selected */}
        {!chatId ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {chatsList.length === 0 ? (
              <div className="text-center py-16 space-y-2">
                <MessageSquare className="w-10 h-10 text-[#525866] mx-auto" />
                <p className="text-sm font-display font-bold text-[#FAFAF9]">No Conversations Yet</p>
                <p className="text-xs text-[#8E95A5] max-w-xs mx-auto">
                  Open any marketplace listing and click "Contact Seller" to start negotiating or proposing a meetup.
                </p>
              </div>
            ) : (
              chatsList.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setRecipientUser(c.otherUser);
                    setChatId(c.id);
                  }}
                  className="w-full text-left p-3 rounded-xl bg-[#1C1E26] hover:bg-[#262934] border border-[#262934] flex items-center gap-3 transition-colors"
                >
                  <Avatar name={c.otherUser?.name} src={c.otherUser?.avatar} isVerified={c.otherUser?.isVerified} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#FAFAF9] truncate">{c.otherUser?.name || 'Verified Student'}</span>
                      {c.updatedAt && (
                        <span className="text-[10px] text-[#8E95A5]">
                          {new Date(c.updatedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#8E95A5] truncate mt-0.5">
                      {c.lastMessage?.text || 'Tap to view conversation'}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        ) : (
          <>
            {/* Optional Product Reference Context Header */}
            {productContext && (
              <div className="p-3 bg-[#1C1E26] border-b border-[#262934] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  {productContext.image && (
                    <img src={productContext.image} alt="" className="w-8 h-8 rounded-lg object-cover" />
                  )}
                  <div>
                    <span className="font-bold text-[#FAFAF9] block line-clamp-1">{productContext.title}</span>
                    <span className="text-[#D4FF00] font-extrabold">₹{productContext.price}</span>
                  </div>
                </div>
                <button
                  onClick={() => setIsOfferOpen(true)}
                  className="px-2.5 py-1 rounded bg-[#D4FF00] text-[#0C0D10] text-xs font-display font-bold hover:bg-[#c6ef00] transition-colors"
                >
                  Make Offer
                </button>
              </div>
            )}

            {/* AI Summary Banner */}
            {aiSummary && (
              <div className="p-3 bg-[#1C1E26] border-b border-[#D4FF00]/30 text-[11px] text-[#FAFAF9] space-y-1">
                <div className="flex items-center justify-between text-[#D4FF00] font-bold">
                  <span className="flex items-center gap-1"><Sparkles className="w-3 h-3" /> AI Conversation Summary</span>
                  <button onClick={() => setAiSummary(null)} className="text-[#8E95A5] hover:text-white">
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-[#8E95A5] whitespace-pre-line">{aiSummary}</p>
              </div>
            )}

            {/* Message History Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, idx) => {
                const isMe =
                  msg.senderId === currentUser?.id ||
                  msg.sender?.id === currentUser?.id ||
                  msg.senderId === 'usr-me';
                return (
                  <div key={msg.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[80%] rounded-xl p-3 text-xs leading-relaxed whitespace-pre-line ${
                        isMe
                          ? 'bg-[#D4FF00] text-[#0C0D10] font-medium rounded-br-none'
                          : 'bg-[#1C1E26] border border-[#262934] text-[#FAFAF9] rounded-bl-none'
                      }`}
                    >
                      {msg.text}
                      <div className="flex items-center justify-end gap-1 mt-1 text-[9px] opacity-70">
                        <span>{new Date(msg.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {isMe && <CheckCheck className="w-3 h-3 text-[#0C0D10]" />}
                      </div>
                    </div>
                  </div>
                );
              })}

              {isTyping && (
                <div className="text-[10px] text-[#8E95A5] animate-pulse italic">
                  {recipientUser?.name || 'Student'} is typing...
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Reply Chips */}
            {quickReplies.length > 0 && (
              <div className="px-3 py-2 bg-[#0C0D10] border-t border-[#262934] flex items-center gap-1.5 overflow-x-auto">
                {quickReplies.map((reply, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSendMessage(undefined, reply)}
                    className="flex-shrink-0 px-2.5 py-1 rounded-full bg-[#1C1E26] hover:bg-[#262934] border border-[#262934] text-[10px] text-[#FAFAF9] transition-colors"
                  >
                    {reply}
                  </button>
                ))}
              </div>
            )}

            {/* Action Toolbar */}
            <div className="p-2 border-t border-[#262934] bg-[#0C0D10] flex items-center justify-around text-xs">
              <button
                type="button"
                onClick={() => setIsOfferOpen(true)}
                className="flex items-center gap-1 text-[#FAFAF9] hover:text-[#D4FF00] font-display font-bold"
              >
                <DollarSign className="w-3.5 h-3.5 text-[#D4FF00]" /> Offer
              </button>
              <button
                type="button"
                onClick={() => setIsMeetupOpen(true)}
                className="flex items-center gap-1 text-[#FAFAF9] hover:text-[#D4FF00] font-display font-bold"
              >
                <Calendar className="w-3.5 h-3.5 text-[#D4FF00]" /> Meetup
              </button>
            </div>

            {/* Input Composer */}
            <form onSubmit={handleSendMessage} className="p-3 bg-[#14161C] border-t border-[#262934] flex items-center gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => {
                  setInputText(e.target.value);
                  socket.emit('typing', { chatId, userId: currentUser?.id, isTyping: true });
                  if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
                  typingTimerRef.current = setTimeout(() => {
                    socket.emit('typing', { chatId, userId: currentUser?.id, isTyping: false });
                  }, 1500);
                }}
                placeholder="Type a message..."
                className="w-full surface-input text-xs rounded-lg px-3 py-2 text-[#FAFAF9] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!inputText.trim()}
                className="p-2 rounded-lg bg-[#D4FF00] hover:bg-[#c6ef00] text-[#0C0D10] disabled:opacity-40 transition-all flex-shrink-0"
              >
                <Send className="w-4 h-4 stroke-[2.5]" />
              </button>
            </form>
          </>
        )}
      </div>

      <OfferModal
        isOpen={isOfferOpen}
        onClose={() => setIsOfferOpen(false)}
        productTitle={productContext?.title || 'Listing Item'}
        originalPrice={productContext?.price || 1000}
        onSubmitOffer={handleSendOffer}
      />

      <MeetupModal
        isOpen={isMeetupOpen}
        onClose={() => setIsMeetupOpen(false)}
        onSubmitMeetup={handleSendMeetup}
      />
    </div>
  );
}

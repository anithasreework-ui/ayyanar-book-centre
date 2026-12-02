import { useState, useRef, useEffect } from 'react';
import axios from 'axios';

const API = 'https://ayyanar-book-centre-1.onrender.com';

// ===== Change the bot's name here =====
const BOT_NAME = 'Ayyanar Nanban';
const BOT_TAGLINE = 'Your friendly book guide';
const CUSTOMER_CARE = '+91 9486208869';

interface Message {
  sender: 'user' | 'bot';
  text: string;
}

const GREETING: Message = {
  sender: 'bot',
  text:
    `Vanakkam! 👋 I'm ${BOT_NAME}, your friend at Ayyanar Book Centre. ` +
    'I can suggest books, help you order, or tell you about our shop. ' +
    'What are you looking for today?',
};

const SUGGESTIONS = [
  'Books for children',
  'How do I order online?',
  'How does store pickup work?',
  'Shop address and timings',
];

// Makes links clickable and removes markdown stars
const renderText = (text: string) => {
  const clean = text.replace(/\*\*/g, '');
  const parts = clean.split(/(https?:\/\/[^\s)]*[^\s).,;!])/g);
  return parts.map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a
        key={i}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        style={{ color: '#1a4a2e', textDecoration: 'underline', fontWeight: 600 }}
      >
        {part.includes('/product') ? 'View book →' : 'Open link →'}
      </a>
    ) : (
      <span key={i}>{part}</span>
    )
  );
};

const ChatBot = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState('english');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || loading) return;

    // Last few messages so the bot remembers the conversation
    const history = messages
      .slice(1)
      .slice(-6)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.text,
      }));

    setMessages((prev) => [...prev, { sender: 'user', text }]);
    setInput('');
    setLoading(true);

    try {
      const res = await axios.post(
        `${API}/ai/chat`,
        { message: text, language, history },
        { timeout: 45000 }
      );
      setMessages((prev) => [
        ...prev,
        { sender: 'bot', text: res.data.reply || 'Sorry, please try again!' },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: `Sorry, I could not reach the server. Please try again, or call us on ${CUSTOMER_CARE}.`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const showSuggestions = messages.length === 1;

  return (
    <>
      {/* Chat Button */}
      <button
        onClick={() => setOpen(!open)}
        aria-label="Open chat"
        className="fixed bottom-6 right-6 text-white w-14 h-14 rounded-full text-2xl shadow-lg z-50"
        style={{ background: '#1a4a2e', border: '2px solid #d4a853' }}
      >
        {open ? '✕' : '💬'}
      </button>

      {/* Chat Window */}
      {open && (
        <div
          className="fixed bottom-24 right-6 bg-white rounded-2xl shadow-2xl z-50 flex flex-col border border-gray-200 overflow-hidden"
          style={{ width: 360, maxWidth: 'calc(100vw - 32px)' }}
        >
          {/* Header */}
          <div
            className="text-white p-3 flex justify-between items-center"
            style={{ background: '#1a4a2e', borderBottom: '2px solid #d4a853' }}
          >
            <div className="flex items-center gap-2">
              <div
                className="rounded-full overflow-hidden flex-shrink-0"
                style={{ width: 34, height: 34, border: '2px solid #d4a853', background: '#fff' }}
              >
                <img
                  src="/logo.jpg"
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
                  onError={(e: any) => {
                    e.target.style.display = 'none';
                  }}
                />
              </div>
              <div>
                <p className="font-bold text-sm">{BOT_NAME}</p>
                <p className="text-xs" style={{ color: '#d4a853' }}>
                  {BOT_TAGLINE}
                </p>
              </div>
            </div>

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="text-black text-xs rounded px-1 py-0.5"
            >
              <option value="english">English</option>
              <option value="tamil">தமிழ்</option>
              <option value="tanglish">Tanglish</option>
            </select>
          </div>

          {/* Messages */}
          <div
            className="flex-1 overflow-y-auto p-3 space-y-2"
            style={{ background: '#faf9f7', minHeight: 260, maxHeight: '55vh' }}
          >
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className="px-3 py-2 rounded-2xl text-sm"
                  style={{
                    maxWidth: '85%',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    ...(msg.sender === 'user'
                      ? { background: '#1a4a2e', color: '#fff', borderBottomRightRadius: 4 }
                      : {
                          background: '#fff',
                          color: '#1f2937',
                          border: '1px solid #e8e4df',
                          borderBottomLeftRadius: 4,
                        }),
                  }}
                >
                  {msg.sender === 'bot' ? renderText(msg.text) : msg.text}
                </div>
              </div>
            ))}

            {showSuggestions && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="text-xs px-3 py-1.5 rounded-full"
                    style={{ border: '1px solid #1a4a2e', color: '#1a4a2e', background: '#fff' }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white px-4 py-2 rounded-2xl text-gray-400 text-sm shadow border">
                  Typing...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t flex gap-2 bg-white">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send(input)}
              placeholder="Type your message..."
              className="flex-1 border rounded-lg px-3 py-1 text-sm focus:outline-none"
            />
            <button
              onClick={() => send(input)}
              disabled={loading || !input.trim()}
              className="text-white px-3 py-1 rounded-lg text-sm disabled:bg-gray-300"
              style={{ background: '#1a4a2e' }}
            >
              Send
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatBot;
import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp, fmt } from '../store';
import { useVoiceSession } from '../hooks/useVoiceSession';
import { Button, Badge, Card } from '../components/ui';

interface SuggestedPrompt {
  label: string;
  query: string;
  category: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  time: string;
}

const LANGUAGE_PROMPTS: Record<string, SuggestedPrompt[]> = {
  te: [
    { label: 'రమేష్ కి 1 kg బియ్యం అమ్మాను', query: 'రమేష్ కి 1 kg బియ్యం అమ్మాను', category: 'Sale' },
    { label: 'బియ్యం ఎంత స్టాక్ ఉంది?', query: 'బియ్యం ఎంత స్టాక్ ఉంది?', category: 'Stock' },
    { label: 'రమేష్ ఎంత బాకీ ఉన్నాడు?', query: 'రమేష్ ఎంత బాకీ ఉన్నాడు?', category: 'Khata' },
    { label: 'ఈరోజు అమ్మకాలు ఎంత?', query: 'ఈరోజు అమ్మకాలు ఎంత?', category: 'Sales' },
  ],
  hi: [
    { label: 'रमेश को 1 किलो चावल बेचा', query: 'रमेश को 1 किलो चावल बेचा', category: 'Sale' },
    { label: 'चावल का कितना स्टॉक बचा है?', query: 'चावल का कितना स्टॉक बचा है?', category: 'Stock' },
    { label: 'रमेश पर कितना उधार बाकी है?', query: 'रमेश पर कितना उधार बाकी है?', category: 'Khata' },
    { label: 'आज की कुल कमाई कितनी हुई?', query: 'आज की कुल कमाई कितनी हुई?', category: 'Sales' },
  ],
  ta: [
    { label: 'ரமேஷிற்கு 1 கிலோ அரிசி விற்றேன்', query: 'ரமேஷிற்கு 1 கிலோ அரிசி விற்றேன்', category: 'Sale' },
    { label: 'அரிசி இருப்பு எவ்வளவு உள்ளது?', query: 'அரிசி இருப்பு எவ்வளவு உள்ளது?', category: 'Stock' },
    { label: 'ரமேஷ் எவ்வளவு கடன் பாக்கி வைத்துள்ளார்?', query: 'ரமேஷ் எவ்வளவு கடன் பாக்கி வைத்துள்ளார்?', category: 'Khata' },
    { label: 'இன்றைய விற்பனை எவ்வளவு?', query: 'இன்றைய விற்பனை எவ்வளவு?', category: 'Sales' },
  ],
  kn: [
    { label: 'ರಮೇಶ್‌ಗೆ 1 ಕೆಜಿ ಅಕ್ಕಿ ಮಾರಾಟ ಮಾಡಿದೆ', query: 'ರಮೇಶ್‌ಗೆ 1 ಕೆಜಿ ಅಕ್ಕಿ ಮಾರಾಟ ಮಾಡಿದೆ', category: 'Sale' },
    { label: 'ಅಕ್ಕಿ ಎಷ್ಟು ಸ್ಟಾಕ್ ಉಳಿದಿದೆ?', query: 'ಅಕ್ಕಿ ಎಷ್ಟು ಸ್ಟಾಕ್ ಉಳಿದಿದೆ?', category: 'Stock' },
    { label: 'ರಮೇಶ್ ಎಷ್ಟು ಸಾಲ ಬಾಕಿ ಉಳಿಸಿಕೊಂಡಿದ್ದಾರೆ?', query: 'ರಮೇಶ್ ಎಷ್ಟು ಸಾಲ ಬಾಕಿ ಉಳಿಸಿಕೊಂಡಿದ್ದಾರೆ?', category: 'Khata' },
    { label: 'ಇಂದಿನ ಒಟ್ಟು ಮಾರಾಟ ಎಷ್ಟು?', query: 'ಇಂದಿನ ಒಟ್ಟು ಮಾರಾಟ ಎಷ್ಟು?', category: 'Sales' },
  ],
  en: [
    { label: 'Sold 1 kg rice to Ramesh', query: 'Sold 1 kg rice to Ramesh', category: 'Sale' },
    { label: 'How much rice is left?', query: 'How much rice is left?', category: 'Stock' },
    { label: 'Who owes me money?', query: 'Who owes me money?', category: 'Khata' },
    { label: 'How much did I sell today?', query: 'How much did I sell today?', category: 'Sales' },
  ],
};

function nowLabel() {
  return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export default function AIAssistant() {
  const { i18n } = useTranslation();
  const { navigate, refreshData } = useApp();
  const currentLang = i18n.language ? i18n.language.substring(0, 2) : 'en';

  const {
    state,
    transcript,
    spokenReply,
    pendingSale,
    saleSuccessMessage,
    errorMessage,
    shopVocabulary,
    connect,
    startListening,
    stopListening,
    sendTextCommand,
    confirmSale,
    cancelSale,
    interruptSpeaking,
  } = useVoiceSession();

  const [textInput, setTextInput] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState(currentLang);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const lastTranscriptRef = useRef('');
  const lastReplyRef = useRef('');
  const lastErrorRef = useRef('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (transcript && transcript !== lastTranscriptRef.current) {
      lastTranscriptRef.current = transcript;
      setMessages(prev => [
        ...prev,
        { id: 'u_' + Date.now() + Math.random(), role: 'user', text: transcript, time: nowLabel() },
      ]);
    }
  }, [transcript]);

  useEffect(() => {
    if (spokenReply && spokenReply !== lastReplyRef.current) {
      lastReplyRef.current = spokenReply;
      setMessages(prev => [
        ...prev,
        { id: 'a_' + Date.now() + Math.random(), role: 'assistant', text: spokenReply, time: nowLabel() },
      ]);
    }
  }, [spokenReply]);

  useEffect(() => {
    if (errorMessage && errorMessage !== lastErrorRef.current) {
      lastErrorRef.current = errorMessage;
      setMessages(prev => [
        ...prev,
        { id: 'e_' + Date.now() + Math.random(), role: 'error', text: errorMessage, time: nowLabel() },
      ]);
    }
  }, [errorMessage]);

  useEffect(() => {
    if (saleSuccessMessage) {
      refreshData();
    }
  }, [saleSuccessMessage, refreshData]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, pendingSale, state]);

  const prompts = LANGUAGE_PROMPTS[selectedLanguage] || LANGUAGE_PROMPTS.en;

  const handleMicClick = () => {
    if (state === 'SPEAKING') {
      interruptSpeaking();
      return;
    }
    if (state === 'LISTENING') {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    sendTextCommand(textInput.trim(), selectedLanguage);
    setTextInput('');
  };

  const handlePromptClick = (query: string) => {
    sendTextCommand(query, selectedLanguage);
  };

  const statusMeta = {
    LISTENING: { label: 'Listening to you…', dot: 'bg-[#10B981] animate-pulse', badge: 'success' as const },
    SPEAKING: { label: 'DukaanSaathi Speaking', dot: 'bg-[#10B981] animate-pulse', badge: 'info' as const },
    PROCESSING: { label: 'Checking shop records…', dot: 'bg-[#F59E0B] animate-pulse', badge: 'warning' as const },
    CONFIRMATION_REQUIRED: { label: 'Confirmation Required', dot: 'bg-[#F97316]', badge: 'warning' as const },
    READY: { label: 'Voice Companion Ready', dot: 'bg-[#10B981]', badge: 'success' as const },
    CONNECTING: { label: 'Connecting…', dot: 'bg-[#10B981] animate-pulse', badge: 'info' as const },
    DISCONNECTED: { label: 'HTTP Fallback Active', dot: 'bg-[#7D948B]', badge: 'default' as const },
    ERROR: { label: 'Connection Issue', dot: 'bg-[#EF4444]', badge: 'error' as const },
  }[state];

  return (
    <div className="flex flex-col h-full bg-[#F4F8F6] pb-16 md:pb-0">
      {/* Assistant Header */}
      <div className="border-b border-[#DCE7E1] bg-white px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[11px] bg-[#032B21] flex items-center justify-center text-white shadow-xs flex-shrink-0">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="22" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold text-[#0F241D]">DukaanSaathi AI</h1>
              <Badge variant="info">Voice Companion</Badge>
            </div>
            <p className="text-xs text-[#5A7168]">Grounded in your live inventory, sales &amp; Khata ledger</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#DCE7E1] bg-[#F4F8F6] text-xs">
            <span className={`w-2 h-2 rounded-full ${statusMeta.dot}`} />
            <span className="font-medium text-[#233B32]">{statusMeta.label}</span>
          </div>
          {state === 'DISCONNECTED' && (
            <Button variant="dark" size="xs" onClick={connect}>
              Reconnect Voice
            </Button>
          )}
        </div>
      </div>

      {/* Main Scrollable Conversation & Voice Workspace */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 max-w-4xl w-full mx-auto flex flex-col gap-5">
        {/* Spoken Language Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-3.5 py-2.5 rounded-[12px] border border-[#DCE7E1]">
          <span className="text-xs font-semibold text-[#5A7168]">Spoken Language</span>
          <div className="flex flex-wrap items-center gap-1">
            {[
              { code: 'te', label: 'తెలుగు' },
              { code: 'hi', label: 'हिन्दी' },
              { code: 'en', label: 'English' },
              { code: 'ta', label: 'தமிழ்' },
              { code: 'kn', label: 'ಕನ್ನಡ' },
            ].map(lang => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setSelectedLanguage(lang.code)}
                className={`text-xs px-2.5 py-1 rounded-[7px] font-medium transition-colors cursor-pointer ${
                  selectedLanguage === lang.code
                    ? 'bg-[#0F241D] text-white'
                    : 'bg-transparent text-[#3E5C51] hover:bg-[#EDF4F0]'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Voice Stage */}
        <Card padding="lg" className="flex flex-col items-center text-center relative overflow-hidden">
          <p className="text-[11px] uppercase tracking-[0.08em] text-[#057A55] font-semibold mb-2">
            Multilingual Voice Billing &amp; Store Q&amp;A
          </p>
          <h2 className="text-base sm:text-lg font-semibold text-[#0F241D] max-w-lg">
            Speak naturally in your mother tongue or type below
          </h2>
          <p className="text-xs text-[#5A7168] mt-1 mb-6">
            Try: &ldquo;Ramesh ki 1 kg rice ammanu&rdquo; or &ldquo;How much rice is left?&rdquo;
          </p>

          {/* Mic Button with Live Animation Rings */}
          <div className="relative flex items-center justify-center mb-4">
            {state === 'LISTENING' && (
              <>
                <span className="absolute w-24 h-24 rounded-full bg-[#EF4444]/20 animate-pulse-ring" />
                <span className="absolute w-20 h-20 rounded-full bg-[#EF4444]/30 animate-ping" />
              </>
            )}
            {state === 'SPEAKING' && (
              <span className="absolute w-24 h-24 rounded-full bg-[#10B981]/20 animate-pulse-ring" />
            )}

            <button
              type="button"
              onClick={handleMicClick}
              aria-label={state === 'LISTENING' ? 'Stop listening' : state === 'SPEAKING' ? 'Interrupt speaking' : 'Start speaking'}
              className={`relative z-10 w-18 h-18 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-md ${
                state === 'LISTENING'
                  ? 'bg-[#DC2626] text-white scale-105 ring-4 ring-[#FEE2E2]'
                  : state === 'SPEAKING'
                  ? 'bg-[#057A55] text-white ring-4 ring-[#D1FAE5]'
                  : state === 'PROCESSING'
                  ? 'bg-[#D97706] text-white ring-4 ring-[#FEF3C7]'
                  : 'bg-[#032B21] text-white hover:bg-[#1E293B]'
              }`}
            >
              {state === 'LISTENING' ? (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" />
                </svg>
              ) : state === 'SPEAKING' ? (
                <div className="flex items-center gap-1 h-6" aria-hidden="true">
                  <span className="w-1 h-5 bg-white rounded-full wave-bar" />
                  <span className="w-1 h-6 bg-white rounded-full wave-bar" />
                  <span className="w-1 h-4 bg-white rounded-full wave-bar" />
                  <span className="w-1 h-6 bg-white rounded-full wave-bar" />
                  <span className="w-1 h-4 bg-white rounded-full wave-bar" />
                </div>
              ) : state === 'PROCESSING' ? (
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="22" />
                </svg>
              )}
            </button>
          </div>

          <p className="text-xs font-semibold text-[#233B32]">
            {state === 'LISTENING' && 'Listening… tap to stop & process'}
            {state === 'SPEAKING' && 'Speaking… tap to interrupt'}
            {state === 'PROCESSING' && 'Checking authoritative database records…'}
            {(state === 'READY' || state === 'DISCONNECTED' || state === 'CONNECTING' || state === 'ERROR' || state === 'CONFIRMATION_REQUIRED') &&
              'Tap microphone to speak'}
          </p>
        </Card>

        {/* Conversational Chat History */}
        {messages.length > 0 && (
          <div className="flex flex-col gap-3">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-slide-up`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-[14px] px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#0F241D] text-white rounded-br-[4px]'
                      : msg.role === 'error'
                      ? 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA] rounded-bl-[4px]'
                      : 'bg-white text-[#0F241D] border border-[#DCE7E1] saas-card rounded-bl-[4px]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 mb-1">
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wider ${
                        msg.role === 'user'
                          ? 'text-[#7D948B]'
                          : msg.role === 'error'
                          ? 'text-[#DC2626]'
                          : 'text-[#057A55]'
                      }`}
                    >
                      {msg.role === 'user' ? 'You' : msg.role === 'error' ? 'System Notice' : 'DukaanSaathi'}
                    </span>
                    <span className="text-[10px] opacity-60 tabular-nums">{msg.time}</span>
                  </div>
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Thinking indicator when processing */}
        {state === 'PROCESSING' && (
          <div className="flex justify-start animate-fade-in">
            <div className="bg-white border border-[#DCE7E1] rounded-[14px] rounded-bl-[4px] px-4 py-3 flex items-center gap-2.5 text-xs text-[#5A7168]">
              <span className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#057A55] dot-1" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#057A55] dot-2" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#057A55] dot-3" />
              </span>
              <span>Querying your shop records…</span>
            </div>
          </div>
        )}

        {/* Interactive Sale Confirmation Card */}
        {pendingSale && (
          <Card padding="md" className="border-2 border-[#F59E0B] bg-[#FFFBEB]/30 space-y-4 animate-slide-up">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#FDE68A]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                <h2 className="text-base font-bold text-[#92400E]">Review &amp; Confirm Sale</h2>
              </div>
              <Badge variant="warning" dot>Pending Merchant Confirmation</Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-[10px] bg-white border border-[#DCE7E1]">
                <span className="text-[#5A7168] block">Customer</span>
                <span className="text-sm font-bold text-[#0F241D]">{pendingSale.customerName}</span>
              </div>
              <div className="p-3 rounded-[10px] bg-white border border-[#DCE7E1]">
                <span className="text-[#5A7168] block">Payment &amp; Verification</span>
                <span className="text-sm font-semibold text-[#0F241D]">
                  {pendingSale.paymentMode} ({pendingSale.verificationStatus})
                </span>
                {pendingSale.verificationNotes && (
                  <p className="text-[11px] text-[#B45309] mt-0.5">{pendingSale.verificationNotes}</p>
                )}
              </div>
            </div>

            <div className="overflow-x-auto border border-[#DCE7E1] rounded-[10px] bg-white">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F4F8F6] border-b border-[#DCE7E1] text-[#5A7168]">
                  <tr>
                    <th className="px-3.5 py-2.5">Item</th>
                    <th className="px-3.5 py-2.5 text-right">Quantity</th>
                    <th className="px-3.5 py-2.5 text-right">Unit Price</th>
                    <th className="px-3.5 py-2.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF4F0]">
                  {pendingSale.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-3.5 py-2.5 font-medium text-[#0F241D]">{item.productName}</td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">{item.quantity} {item.unit}</td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">{fmt(item.unitPrice)}</td>
                      <td className="px-3.5 py-2.5 text-right font-bold tabular-nums">{fmt(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white p-3.5 rounded-[10px] border border-[#FDE68A] flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-[#92400E]">Total Bill Amount</span>
                <p className="text-xs text-[#78350F] mt-0.5 tabular-nums">
                  Paid: {fmt(pendingSale.amountPaid)} · Khata Credit: {fmt(pendingSale.amountCredit)}
                </p>
              </div>
              <span className="text-xl font-bold text-[#92400E] tabular-nums">{fmt(pendingSale.totalAmount)}</span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <Button variant="secondary" size="sm" onClick={() => cancelSale(pendingSale.draftId)}>
                Cancel
              </Button>
              <Button variant="secondary" size="sm" onClick={() => navigate('sales')}>
                Open Sales
              </Button>
              <Button variant="dark" size="sm" onClick={() => confirmSale(pendingSale.draftId)}>
                Confirm Sale (Avunu / Yes)
              </Button>
            </div>
          </Card>
        )}

        {/* Sale Success Notification */}
        {saleSuccessMessage && (
          <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-slide-up">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#059669] flex items-center justify-center text-white font-bold flex-shrink-0">
                ✓
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#065F46]">Sale Finalized Successfully</h3>
                <p className="text-xs text-[#047857] mt-0.5">{saleSuccessMessage}</p>
              </div>
            </div>
            <Button variant="success" size="sm" onClick={() => navigate('sales')}>
              View in Sales →
            </Button>
          </div>
        )}

        {/* Suggested Prompts */}
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A7168] block mb-2.5">
            Suggested Shop Commands
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {prompts.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handlePromptClick(p.query)}
                className="text-left px-3.5 py-2.5 rounded-[10px] bg-white border border-[#DCE7E1] hover:border-[#A7F3D0] hover:bg-[#ECFDF5]/40 text-xs text-[#0F241D] transition-all cursor-pointer flex items-center justify-between gap-2"
              >
                <span className="font-medium truncate">&ldquo;{p.label}&rdquo;</span>
                <Badge variant="default">{p.category}</Badge>
              </button>
            ))}
          </div>
        </div>

        {/* Live Shop Vocabulary */}
        {shopVocabulary.length > 0 && (
          <Card padding="sm" className="text-xs">
            <span className="text-[#5A7168] font-semibold block mb-2">
              Live Shop Vocabulary (Grounded in Database)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {shopVocabulary.slice(0, 15).map((term, i) => (
                <span key={i} className="px-2.5 py-1 bg-[#EDF4F0] rounded-full text-[11px] font-medium text-[#233B32]">
                  {term}
                </span>
              ))}
            </div>
          </Card>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Composer */}
      <div className="border-t border-[#DCE7E1] bg-white px-4 sm:px-6 py-3">
        <form onSubmit={handleSendText} className="max-w-4xl mx-auto flex items-center gap-2">
          <input
            type="text"
            value={textInput}
            onChange={e => setTextInput(e.target.value)}
            placeholder="Ask about stock, Khata balances, or record a sale (e.g., 'Ramesh ki 1 kg rice ammanu')…"
            className="flex-1 text-sm px-4 py-2.5 rounded-[10px] border border-[#DCE7E1] bg-[#F4F8F6] focus:bg-white focus:outline-none focus:border-[#057A55] focus:ring-3 focus:ring-[#ECFDF5] transition-all"
          />
          <Button type="submit" variant="dark" disabled={!textInput.trim()}>
            Send
          </Button>
        </form>
      </div>
    </div>
  );
}

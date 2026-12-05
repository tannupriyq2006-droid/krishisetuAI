import { Mic, MicOff, Send, Volume2, VolumeX, CheckCircle2, ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.ts';
import type { CropCategory, VoiceSaathiResponse } from '../types.ts';

export interface VoiceListingDraft {
  cropName?: string;
  category?: CropCategory;
  quantityQuintals?: number;
  district?: string;
  villageOrLocality?: string;
  expectedPricePerQuintal?: number;
  qualityGrade?: string;
  storageAvailable?: boolean;
  description?: string;
}

interface VoiceSaathiPanelProps {
  onApplyListingDraft?: (draft: VoiceListingDraft) => void;
  onNavigate?: (path: string) => void;
  compact?: boolean;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceSaathiPanel({
  onApplyListingDraft,
  onNavigate,
  compact = false,
}: VoiceSaathiPanelProps) {
  const [language, setLanguage] = useState<'hi-IN' | 'bho' | 'en-IN'>('hi-IN');
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [history, setHistory] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const [latestResponse, setLatestResponse] = useState<VoiceSaathiResponse | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const samplePrompts =
    language === 'en-IN'
      ? [
          'I have 50 quintals of wheat to sell in Gaya',
          'Find nearby buyers for my wheat',
          'Who is offering the best net price?',
        ]
      : language === 'bho'
        ? [
            'Hamra paas 50 quintal gehun ba, Gaya mein beche ke ba',
            'Hamra gehun khatir aas paas buyer khoja',
            'Sabse achha daam ke de rahal ba?',
          ]
        : [
            'Mere paas 50 quintal gehun hai, mujhe Gaya mein bechna hai.',
            'Mere gehun ke liye aas paas buyer dhundo.',
            'Kaun sabse achha daam de raha hai?',
          ];

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'en-IN' ? 'en-IN' : 'hi-IN';
    utterance.rate = 0.95;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  const startListening = () => {
    setErrorMsg('');
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg(
        'Voice microphone recognition is not supported in this browser. Please type your command in the box below.',
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = language === 'en-IN' ? 'en-IN' : 'hi-IN';
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = (event) => {
        const chunks: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          chunks.push(event.results[i][0].transcript);
        }
        setTranscript(chunks.join(' ').trim());
      };
      rec.onerror = (event) => {
        setListening(false);
        if (event.error === 'not-allowed') {
          setErrorMsg('Microphone permission was denied. Allow mic access or type your request below.');
        } else if (event.error !== 'no-speech') {
          setErrorMsg(`Voice recognition paused (${event.error}). You can edit or type below.`);
        }
      };
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setErrorMsg('Could not access microphone. You can type your request below.');
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const sendCommand = async (inputText?: string) => {
    const queryText = (inputText ?? transcript).trim();
    if (!queryText) {
      setErrorMsg('Please speak or enter a question first.');
      return;
    }
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await api.voiceSaathi({
        transcript: queryText,
        language,
        history,
      });
      setLatestResponse(res);
      setHistory((prev) => [
        ...prev.slice(-4),
        { role: 'user', text: queryText },
        { role: 'assistant', text: res.spokenReply },
      ]);
      speakText(res.spokenReply);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Voice Saathi could not process that.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="KrishiSetu Voice Saathi Assistant"
      className="bg-white border border-[#DCE3D8] rounded-xl p-5 sm:p-7"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EBF0E8]">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#112118]">
            KrishiSetu Voice Saathi
          </h2>
          <p className="text-sm text-[#4E6155] mt-1">
            Speak or type in Hindi, Bhojpuri, or English to list crops, find real buyers, or compare net earnings.
          </p>
        </div>

        {/* Language Segmented Control */}
        <div className="inline-flex items-center gap-1 p-1 bg-[#FAF8F3] border border-[#E2E6DC] rounded-lg self-start">
          {(
            [
              { id: 'hi-IN', label: 'Hindi' },
              { id: 'bho', label: 'Bhojpuri' },
              { id: 'en-IN', label: 'English' },
            ] as const
          ).map((lang) => (
            <button
              key={lang.id}
              type="button"
              onClick={() => setLanguage(lang.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                language === lang.id
                  ? 'bg-[#14452F] text-white'
                  : 'text-[#3F5247] hover:text-[#112118]'
              }`}
            >
              {lang.label}
            </button>
          ))}
        </div>
      </div>

      {/* Microphone Control Bar */}
      <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
        <div className="flex items-center gap-3">
          {!listening ? (
            <button
              type="button"
              onClick={startListening}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#14452F] hover:bg-[#1C5B3E] text-white font-semibold text-base transition-colors whitespace-nowrap shrink-0 min-h-[48px]"
            >
              <Mic className="w-5 h-5" />
              <span>Start Speaking</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopListening}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white font-semibold text-base transition-colors whitespace-nowrap shrink-0 min-h-[48px]"
            >
              <MicOff className="w-5 h-5" />
              <span>Stop Listening</span>
            </button>
          )}

          {speaking ? (
            <button
              type="button"
              onClick={stopSpeaking}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-lg border border-[#D4DDD3] bg-[#FAF8F3] text-[#112118] text-sm font-medium min-h-[48px] whitespace-nowrap shrink-0"
            >
              <VolumeX className="w-4 h-4" />
              <span>Mute</span>
            </button>
          ) : latestResponse?.spokenReply ? (
            <button
              type="button"
              onClick={() => speakText(latestResponse.spokenReply)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-lg border border-[#D4DDD3] bg-[#FAF8F3] text-[#112118] text-sm font-medium min-h-[48px] whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-4 h-4" />
              <span>Listen Again</span>
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-3 text-sm text-[#4E6155]">
          {listening ? (
            <div className="flex items-center gap-2 text-[#B91C1C] font-semibold">
              <div className="flex items-center gap-1 h-5" aria-hidden="true">
                <span className="w-1 h-4 bg-[#B91C1C] rounded-full voice-bar" />
                <span
                  className="w-1 h-5 bg-[#B91C1C] rounded-full voice-bar"
                  style={{ animationDelay: '0.15s' }}
                />
                <span
                  className="w-1 h-3 bg-[#B91C1C] rounded-full voice-bar"
                  style={{ animationDelay: '0.3s' }}
                />
              </div>
              <span>Microphone Active — Speak clearly now</span>
            </div>
          ) : (
            <span>
              Status: {loading ? 'Analyzing your request...' : 'Microphone Ready'}
            </span>
          )}
        </div>
      </div>

      {/* Editable Speech Transcription / Text Input */}
      <div className="mt-4">
        <label htmlFor="voice-transcript-input" className="block text-xs font-medium text-[#4E6155] mb-1.5">
          Recognized Speech or Typed Request (edit anytime if a word was misheard)
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            id="voice-transcript-input"
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') sendCommand();
            }}
            placeholder="e.g., Mere paas 50 quintal gehun hai, mujhe Gaya mein bechna hai"
            className="flex-1 min-h-[46px] px-4 py-2.5 rounded-lg border border-[#CFD8CE] bg-[#FAF8F3] text-[#112118] text-base focus:outline-2 focus:outline-[#14452F]"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => sendCommand()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#2D7A4D] hover:bg-[#23633D] disabled:opacity-60 text-white font-semibold text-sm min-h-[46px] whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>{loading ? 'Processing...' : 'Ask Saathi'}</span>
          </button>
        </div>
      </div>

      {/* Quick Tap Example Prompts */}
      {!compact && (
        <div className="mt-4">
          <div className="text-xs font-medium text-[#4E6155] mb-2">Try saying or tapping:</div>
          <div className="flex flex-wrap gap-2">
            {samplePrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setTranscript(prompt);
                  sendCommand(prompt);
                }}
                className="text-left text-xs font-medium px-3 py-2 rounded-lg border border-[#DCE3D8] bg-[#FAF8F3] hover:bg-[#EEF3EC] text-[#14452F] transition-colors"
              >
                “{prompt}”
              </button>
            ))}
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
        >
          {errorMsg}
        </div>
      )}

      {/* AI Response Card */}
      {latestResponse && (
        <div className="mt-5 p-5 rounded-xl bg-[#FAF8F3] border border-[#DCE3D8] space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#2D7A4D]">
                Saathi Response · {latestResponse.intent.replace('_', ' ')}
              </div>
              <p className="mt-1.5 text-base font-medium text-[#112118] leading-relaxed">
                {latestResponse.spokenReply}
              </p>
            </div>
          </div>

          {/* Structured Listing Extraction with Explicit Confirmation Rule */}
          {latestResponse.intent === 'create_listing' && latestResponse.extractedListing && (
            <div className="p-4 rounded-lg bg-white border border-[#DCE3D8] space-y-3">
              <div className="text-sm font-semibold text-[#112118]">
                Extracted Crop Details (Review &amp; Confirm Before Publishing)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div>
                  <span className="block text-xs text-[#4E6155]">Crop</span>
                  <span className="font-semibold text-[#112118]">
                    {latestResponse.extractedListing.cropName || 'Not specified'}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-[#4E6155]">Quantity</span>
                  <span className="font-mono tabular-nums font-semibold text-[#112118]">
                    {latestResponse.extractedListing.quantityQuintals
                      ? `${latestResponse.extractedListing.quantityQuintals} qtl`
                      : 'Not specified'}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-[#4E6155]">District</span>
                  <span className="font-semibold text-[#112118]">
                    {latestResponse.extractedListing.district || 'Not specified'}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-[#4E6155]">Expected Price</span>
                  <span className="font-mono tabular-nums font-semibold text-[#112118]">
                    {latestResponse.extractedListing.expectedPricePerQuintal
                      ? `₹${latestResponse.extractedListing.expectedPricePerQuintal}/qtl`
                      : 'Needs input'}
                  </span>
                </div>
              </div>

              {latestResponse.missingFields && latestResponse.missingFields.length > 0 && (
                <p className="text-xs text-[#92400E]">
                  Please confirm or complete: {latestResponse.missingFields.join(', ')}. Nothing is
                  published until you review and submit.
                </p>
              )}

              <div className="flex flex-wrap gap-3 pt-1">
                {onApplyListingDraft ? (
                  <button
                    type="button"
                    onClick={() => onApplyListingDraft(latestResponse.extractedListing!)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#14452F] text-white text-sm font-semibold hover:bg-[#1C5B3E]"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Fill Crop Listing Form for Review</span>
                  </button>
                ) : (
                  onNavigate && (
                    <button
                      type="button"
                      onClick={() => {
                        sessionStorage.setItem(
                          'krishisetu_voice_draft',
                          JSON.stringify(latestResponse.extractedListing),
                        );
                        onNavigate('/sell-crops');
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#14452F] text-white text-sm font-semibold hover:bg-[#1C5B3E]"
                    >
                      <span>Open Sell Your Crop Form</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* Real Matched Buyers from Database */}
          {latestResponse.matchedBuyersSummary && latestResponse.matchedBuyersSummary.length > 0 && (
            <div className="p-4 rounded-lg bg-white border border-[#DCE3D8] space-y-2.5">
              <div className="text-sm font-semibold text-[#112118]">
                Registered Buyers Found in Database
              </div>
              <div className="divide-y divide-[#EEF2EC]">
                {latestResponse.matchedBuyersSummary.map((b, i) => (
                  <div
                    key={`${b.buyerName}-${i}`}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <span className="font-semibold text-[#112118]">{b.organization}</span>
                      <span className="text-[#4E6155]">
                        {' '}
                        · {b.buyerName} · {b.district}
                      </span>
                    </div>
                    <div className="font-mono tabular-nums font-semibold text-[#14452F]">
                      ₹{b.offeredPricePerQuintal}/qtl · {b.requiredQuantityQuintals} qtl
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Best Net Offer Summary */}
          {latestResponse.bestOfferSummary && latestResponse.bestOfferSummary.buyerName && (
            <div className="p-4 rounded-lg bg-white border border-[#DCE3D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#2D7A4D]">
                  Highest Estimated Net Earnings Offer
                </div>
                <div className="text-base font-bold text-[#112118] mt-0.5">
                  {latestResponse.bestOfferSummary.buyerName}
                </div>
                <div className="text-xs text-[#4E6155] mt-0.5">
                  Gross ₹{latestResponse.bestOfferSummary.grossValue?.toLocaleString('en-IN')} − Transport ₹
                  {latestResponse.bestOfferSummary.transportCost?.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-[#4E6155]">Net Earnings</div>
                <div className="text-xl font-mono tabular-nums font-bold text-[#14452F]">
                  ₹{latestResponse.bestOfferSummary.estimatedNetEarnings?.toLocaleString('en-IN')}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

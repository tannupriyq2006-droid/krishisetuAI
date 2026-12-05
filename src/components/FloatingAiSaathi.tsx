import { Mic, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { VoiceSaathiPanel, type VoiceListingDraft } from './VoiceSaathiPanel.tsx';

interface FloatingAiSaathiProps {
  open: boolean;
  onToggle: (next: boolean) => void;
  onApplyListingDraft: (draft: VoiceListingDraft) => void;
  onNavigate: (path: string) => void;
}

export function FloatingAiSaathi({
  open,
  onToggle,
  onApplyListingDraft,
  onNavigate,
}: FloatingAiSaathiProps) {
  return (
    <>
      {/* Floating Trigger Button */}
      <button
        type="button"
        onClick={() => onToggle(true)}
        aria-label="Open AI Saathi Voice and Chat Assistant"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-5 py-3.5 rounded-full bg-[#14452F] hover:bg-[#1C5B3E] text-white font-semibold text-sm shadow-lg transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14452F]"
      >
        <Mic className="w-5 h-5" />
        <span>Ask AI Saathi</span>
      </button>

      {/* Interactive Voice & Chat Drawer */}
      <AnimatePresence>
        {open && (
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
            role="dialog"
            aria-modal="true"
            aria-label="AI Saathi Interactive Assistant"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-xl h-full bg-[#FAF8F3] border-l border-[#DCE3D8] overflow-y-auto p-4 sm:p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-[#DCE3D8]">
                <div>
                  <h2 className="text-lg font-bold text-[#14452F]">
                    AI Saathi — Voice &amp; Chat Helper
                  </h2>
                  <p className="text-xs text-[#4E6155]">
                    Speak or type in Hindi, Bhojpuri, or English. Nothing publishes without your approval.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggle(false)}
                  aria-label="Close AI Saathi panel"
                  className="w-10 h-10 rounded-lg border border-[#CFD8CE] bg-white flex items-center justify-center text-[#112118] hover:bg-[#EEF3EC]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <VoiceSaathiPanel
                onNavigate={(path) => {
                  onToggle(false);
                  onNavigate(path);
                }}
                onApplyListingDraft={(draft) => {
                  onToggle(false);
                  onApplyListingDraft(draft);
                }}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { X } from "lucide-react";
import samAvatar from "../assets/sam-avatar.png";

const SAM_MESSAGES = [
  "Hi, I'm Sam! Tap to plan your day.",
  "Need help organizing groceries or tasks?",
  "Ask me for quick meal ideas anytime.",
  "Want a quick budget check?",
];

const BUBBLE_DISMISSED_KEY = "minddo.sam.bubbleDismissed";

export default function FloatingSamButton() {
  const navigate = useNavigate();
  const location = useLocation();
  const [showBubble, setShowBubble] = useState(false);
  const [messageIndex, setMessageIndex] = useState(0);

  const isSamPage = location.pathname === "/sam" || location.pathname === "/command-center";

  // Show gentle one-time suggestion bubble only if not dismissed in this session
  useEffect(() => {
    if (isSamPage) {
      setShowBubble(false);
      return;
    }

    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem(BUBBLE_DISMISSED_KEY) === "true";
    } catch {
      dismissed = false;
    }
    if (dismissed) return;

    const initialTimer = setTimeout(() => {
      setMessageIndex(Math.floor(Math.random() * SAM_MESSAGES.length));
      setShowBubble(true);
    }, 3500);

    return () => {
      clearTimeout(initialTimer);
    };
  }, [isSamPage]);

  // Auto-dismiss suggestion bubble after 6 seconds so it never blocks content
  useEffect(() => {
    if (!showBubble) return;
    const autoDismiss = setTimeout(() => {
      setShowBubble(false);
    }, 6000);
    return () => clearTimeout(autoDismiss);
  }, [showBubble]);

  // Hide bubble whenever user switches routes
  useEffect(() => {
    setShowBubble(false);
  }, [location.pathname]);

  if (isSamPage) {
    return null;
  }

  const handleOpenChat = () => {
    setShowBubble(false);
    navigate("/sam");
  };

  const handleDismiss = (e) => {
    e.stopPropagation();
    setShowBubble(false);
    try {
      sessionStorage.setItem(BUBBLE_DISMISSED_KEY, "true");
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div
      className="fixed left-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:left-auto lg:right-6 lg:bottom-6 z-[45] flex flex-col items-start lg:items-end pointer-events-none"
      aria-label="Sam AI Assistant"
    >
      {/* Compact Dismissible Suggestion Bubble */}
      {showBubble && (
        <div
          onClick={handleOpenChat}
          className="pointer-events-auto mb-2 max-w-[210px] sm:max-w-[240px] bg-white/95 dark:bg-[#1a1824]/95 backdrop-blur-md border border-[#703ceb]/35 shadow-lg shadow-[#703ceb]/15 rounded-2xl rounded-bl-xs lg:rounded-bl-2xl lg:rounded-br-xs p-2.5 text-left cursor-pointer transition-all duration-200 animate-scale-in relative"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#703ceb] dark:text-[#b794ff]">
              Sam AI
            </span>
            <button
              type="button"
              onClick={handleDismiss}
              className="flex h-6 w-6 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              aria-label="Dismiss Sam suggestion"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-snug">
            {SAM_MESSAGES[messageIndex]}
          </p>
        </div>
      )}

      {/* Smaller circular FAB on mobile, fully visible with safe margin */}
      <button
        type="button"
        onClick={handleOpenChat}
        className="pointer-events-auto relative flex h-12 w-12 lg:h-14 lg:w-14 items-center justify-center rounded-full bg-[#703ceb] hover:bg-[#5f2fd0] shadow-lg shadow-[#703ceb]/35 ring-2 ring-white dark:ring-[#1c1c28] hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer focus:outline-none focus:ring-4 focus:ring-[#703ceb]/40 overflow-hidden shrink-0"
        title="Ask Sam AI"
        aria-label="Open Sam AI chat"
      >
        <img
          src={samAvatar}
          alt="Sam AI"
          className="h-full w-full rounded-full object-cover sam-waving bg-[#703ceb] pointer-events-none select-none"
        />
      </button>
    </div>
  );
}

import React, { Component, lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { CheckCircle2, CircleDollarSign, RefreshCcw, Search, Undo2, Wallet } from 'lucide-react';
import type { AomiSendApi } from '../aomi/AomiEscrowChat.tsx';
import { buildEscrowPrompts, type EscrowPrompt } from '../aomi/config.ts';

const AomiEscrowChat = lazy(() =>
  import('../aomi/AomiEscrowChat.tsx').then((module) => ({ default: module.AomiEscrowChat })),
);
import { getExplorerAddressUrl, truncateAddress } from '../contract/config.ts';

interface AomiEscrowSectionProps {
  contractAddress: string;
  userAddress?: string | null;
}

interface ChatBoundaryState {
  error: Error | null;
}

class ChatBoundary extends Component<{ children: React.ReactNode }, ChatBoundaryState> {
  state: ChatBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ChatBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-full items-center justify-center px-6 text-center">
          <p className="max-w-sm text-sm text-slate-400">
            Aomi didn’t finish loading. Refresh the page to open the chat again. The rest of escrow still works.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

const PROMPT_ICONS = {
  status: Search,
  balance: Wallet,
  create: CircleDollarSign,
  release: CheckCircle2,
  refund: Undo2,
} as const;

export function scrollToAomi(): void {
  document.getElementById('ask-aomi')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export const AomiEscrowSection: React.FC<AomiEscrowSectionProps> = ({
  contractAddress,
  userAddress,
}) => {
  const apiRef = useRef<AomiSendApi | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const prompts = useMemo(
    () => buildEscrowPrompts(contractAddress, userAddress),
    [contractAddress, userAddress],
  );

  const onReady = useCallback((api: AomiSendApi) => {
    apiRef.current = api;
    setReady(true);
  }, []);

  const ask = async (prompt: EscrowPrompt) => {
    const api = apiRef.current;
    if (!api || busy || sendingId) return;
    setSendingId(prompt.id);
    setSendError(null);
    try {
      await api.sendMessage(prompt.text);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Aomi could not send that message.';
      setSendError(message);
    } finally {
      setSendingId(null);
    }
  };

  const disabled = !ready || busy || sendingId !== null;

  return (
    <section
      id="ask-aomi"
      data-testid="aomi-escrow-section"
      className="scroll-mt-20 rounded-2xl border border-slate-800 bg-[#0f172a]"
    >
      <div className="space-y-3 px-4 py-4 sm:px-5 sm:py-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>Aomi · Base Sepolia</span>
            </div>
            <h2 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
              Ask Aomi to run this escrow
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-400 sm:text-sm">
              Pick a prompt or type your own. Aomi turns it into a simulated Base Sepolia transaction, then your wallet signs it. Guest chat works before you connect, with no API key.
            </p>
          </div>
          <a
            href={getExplorerAddressUrl(contractAddress)}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 self-start rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 font-mono text-[11px] text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
          >
            {truncateAddress(contractAddress, 6, 4)}
          </a>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Escrow prompts">
          {prompts.map((prompt) => {
            const Icon = PROMPT_ICONS[prompt.id as keyof typeof PROMPT_ICONS] ?? Search;
            const pending = sendingId === prompt.id;
            return (
              <button
                key={prompt.id}
                type="button"
                data-testid={`aomi-prompt-${prompt.id}`}
                disabled={disabled}
                onClick={() => void ask(prompt)}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900/70 px-3 text-xs font-medium text-slate-200 transition-colors hover:border-emerald-500/40 hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pending ? (
                  <RefreshCcw className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                ) : (
                  <Icon className="h-3.5 w-3.5 text-emerald-400" />
                )}
                <span>{prompt.label}</span>
              </button>
            );
          })}
        </div>

        {sendError && (
          <p role="alert" className="text-xs text-rose-300">
            {sendError}
          </p>
        )}
      </div>

      <div className="h-[min(40rem,72dvh)] min-h-[28rem] overflow-hidden rounded-b-2xl border-t border-slate-800">
        <ChatBoundary>
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Opening Aomi…
              </div>
            }
          >
            <AomiEscrowChat
              contractAddress={contractAddress}
              userAddress={userAddress}
              onReady={onReady}
              onBusy={setBusy}
            />
          </Suspense>
        </ChatBoundary>
      </div>
    </section>
  );
};

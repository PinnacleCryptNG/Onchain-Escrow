import React, { useEffect, useMemo, useRef } from 'react';
import type { AomiRuntimeApi } from '@aomi-labs/react';
import { useAomiRuntime } from '@aomi-labs/react';
import { AomiFrame } from '@aomi-labs/widget/frame';
import {
  AomiWalletKitProvider,
  ShellTransportProvider,
  SvmWalletBindingGate,
  createWidgetX402Client,
  useAomiWalletKit,
} from '@aomi-labs/widget/host-composition';
import { AOMI_AGENT, AOMI_API_KEY, AOMI_BASE_URL, aomiWallets } from './config.ts';

export type AomiSendApi = Pick<AomiRuntimeApi, 'sendMessage' | 'isRunning' | 'isSubmitting'>;

interface AomiEscrowChatProps {
  contractAddress: string;
  userAddress?: string | null;
  onReady: (api: AomiSendApi) => void;
  onBusy: (busy: boolean) => void;
}

/**
 * Aomi chat wired the same way `AomiWidget` wires it: browser-wallet auth,
 * guest session by default, Base Sepolia only, and no API key unless one is set.
 * Prompts above this pane call `onReady` so they can send through the live runtime.
 */
export const AomiEscrowChat: React.FC<AomiEscrowChatProps> = ({
  contractAddress,
  userAddress,
  onReady,
  onBusy,
}) => {
  return (
    <AomiWalletKitProvider
      agent={AOMI_AGENT}
      auth={false}
      wallets={aomiWallets}
      execution={{ aa: 'off', sponsorship: { mode: 'disabled' } }}
      account={{
        mode: 'aomi-backend',
        baseUrl: AOMI_BASE_URL,
        widgetAuth: { mode: 'wallet' },
      }}
    >
      <AomiEscrowFrame
        contractAddress={contractAddress}
        userAddress={userAddress}
        onReady={onReady}
        onBusy={onBusy}
      />
    </AomiWalletKitProvider>
  );
};

const AomiEscrowFrame: React.FC<AomiEscrowChatProps> = ({
  contractAddress,
  userAddress,
  onReady,
  onBusy,
}) => {
  const walletKit = useAomiWalletKit();
  const paymentClient = useMemo(
    () => createWidgetX402Client(walletKit),
    [walletKit],
  );
  const clientOptions = useMemo(
    () => ({
      ...(AOMI_API_KEY ? { apiKey: AOMI_API_KEY } : {}),
      ...(paymentClient ? { x402: paymentClient } : {}),
      ...(walletKit.getAccountBearer
        ? { getAccountBearer: walletKit.getAccountBearer }
        : {}),
    }),
    [paymentClient, walletKit.getAccountBearer],
  );
  const persistenceKey = `onchain-escrow:${(userAddress ?? 'guest').toLowerCase()}:${contractAddress.toLowerCase()}`;

  return (
    <ShellTransportProvider baseUrl={AOMI_BASE_URL} getBearer={walletKit.getAccountBearer}>
      <AomiFrame.Root
        backendUrl={AOMI_BASE_URL}
        agent={AOMI_AGENT}
        agentTarget={{ agent: AOMI_AGENT }}
        className="dark escrow-aomi-frame"
        width="100%"
        height="100%"
        walletPosition="footer"
        walletFamilies={['evm']}
        walletConnectLabel="Connect wallet"
        showSidebar
        persistThread
        threadPersistenceKey={persistenceKey}
        clientOptions={clientOptions}
        accountSessionAvailable={Boolean(walletKit.accountUser)}
      >
        <SvmWalletBindingGate />
        <RuntimeBridge onReady={onReady} onBusy={onBusy} />
        <AomiFrame.Header />
        <AomiFrame.Composer
          welcomeTitle="Settle an escrow on Base Sepolia"
          withControl
          controlBarProps={{ hideApiKey: true, hideSecrets: true }}
        />
      </AomiFrame.Root>
    </ShellTransportProvider>
  );
};

const RuntimeBridge: React.FC<{
  onReady: (api: AomiSendApi) => void;
  onBusy: (busy: boolean) => void;
}> = ({ onReady, onBusy }) => {
  const api = useAomiRuntime();
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    onReadyRef.current(api);
  }, [api]);

  const busy = api.isRunning || api.isSubmitting;
  useEffect(() => {
    onBusy(busy);
  }, [busy, onBusy]);

  return null;
};

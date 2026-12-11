import { baseSepolia } from 'viem/chains';
import { baseSepoliaRpcUrl } from '../wagmi.ts';
import type { WalletPresentationConfig } from '@aomi-labs/widget';

const DEFAULT_BASE_URL = 'https://aomi.chat';
const DEFAULT_AGENT = 'aomi/main';

/** Same slug shape the widget accepts: `publisher/name`. */
const AGENT_SLUG = /^[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._-]*$/;

function trimmed(value: string | undefined): string {
  return value?.trim() ?? '';
}

/** Public Aomi origin. Guest chat uses https://aomi.chat when this is unset or invalid. */
export function resolveAomiBaseUrl(): string {
  const raw = trimmed(import.meta.env.VITE_AOMI_BASE_URL).replace(/\/+$/, '');
  if (/^https?:\/\/[^/]/.test(raw)) return raw;
  return DEFAULT_BASE_URL;
}

/** Hosted agent. Falls back to Aomi's own public agent. */
export function resolveAomiAgent(): string {
  const raw = trimmed(import.meta.env.VITE_AOMI_AGENT);
  if (AGENT_SLUG.test(raw)) return raw;
  return DEFAULT_AGENT;
}

/**
 * Optional agent key for a private agent. Public `aomi/main` does not need one.
 * Never required for guest chat.
 */
export function resolveAomiApiKey(): string | undefined {
  const raw = trimmed(import.meta.env.VITE_AOMI_API_KEY);
  return raw || undefined;
}

export const AOMI_BASE_URL = resolveAomiBaseUrl();
export const AOMI_AGENT = resolveAomiAgent();
export const AOMI_API_KEY = resolveAomiApiKey();

const walletConnectProjectId = trimmed(import.meta.env.VITE_WALLETCONNECT_PROJECT_ID);

/**
 * Browser wallets only, locked to Base Sepolia.
 * The widget ships its own wagmi 2 runtime, separate from this app's wagmi 3 provider,
 * so signing happens in Aomi's wallet button with the visitor's injected wallet.
 */
export const aomiWallets: WalletPresentationConfig = {
  evm: {
    chains: [baseSepolia],
    preset: 'popular',
    appName: 'Onchain Escrow',
    rpcUrls: {
      [baseSepolia.id]: baseSepoliaRpcUrl,
    },
    ...(walletConnectProjectId ? { walletConnectProjectId } : {}),
  },
  solana: false,
};

export interface EscrowPrompt {
  id: string;
  label: string;
  text: string;
}

function walletLine(userAddress?: string | null): string {
  if (!userAddress) {
    return 'I may not have a wallet connected yet.';
  }
  return `My wallet address in this app is ${userAddress}.`;
}

/** One-click asks that name this deployment, the chain, and the contract methods. */
export function buildEscrowPrompts(
  contractAddress: string,
  userAddress?: string | null,
): EscrowPrompt[] {
  const who = walletLine(userAddress);
  return [
    {
      id: 'status',
      label: 'Escrow status',
      text: `On Base Sepolia (chain id 84532), read the Onchain Escrow contract at ${contractAddress}. Tell me the deal count, how much ETH is locked (getContractBalance), and summarize the latest deals with id, title, buyer, seller, amount, status, and deadline. ${who} This is a read; do not ask me to sign.`,
    },
    {
      id: 'balance',
      label: 'Wallet balance',
      text: `What is the ETH balance of my wallet on Base Sepolia (chain id 84532)? ${who} If you do not have an address yet, say so and tell me to connect the wallet in this chat. Do not send a transaction.`,
    },
    {
      id: 'create',
      label: 'Create escrow',
      text: `On Base Sepolia, prepare a transaction to fund an escrow on contract ${contractAddress}. Call createDeal(address payable seller, uint256 deadline, string title) with 0.001 ETH attached, title "Demo delivery", and a deadline 60 minutes from now. ${who} If you do not know the seller address, ask me for it before building the transaction. Show the simulated call and wait for my wallet to sign. Do not broadcast anything until I approve.`,
    },
    {
      id: 'release',
      label: 'Release funds',
      text: `On Base Sepolia, look up deals on the Onchain Escrow contract at ${contractAddress}. ${who} If I am the buyer on an active deal, prepare releaseFunds(uint256 dealId) for that deal and wait for my wallet to sign. If you need a deal id, ask me. Do not broadcast anything until I approve.`,
    },
    {
      id: 'refund',
      label: 'Refund deposit',
      text: `On Base Sepolia, look up deals on the Onchain Escrow contract at ${contractAddress}. ${who} If a deal I bought is still active and past its deadline, prepare reclaimFunds(uint256 dealId) so I can take the deposit back. Show the simulated transaction and wait for my wallet to sign. If you need a deal id, ask me. Do not broadcast anything until I approve.`,
    },
  ];
}

/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PRIVY_APP_ID?: string;
  readonly VITE_ALCHEMY_API_KEY?: string;
  readonly VITE_WALLETCONNECT_PROJECT_ID?: string;
  readonly VITE_ESCROW_CONTRACT_ADDRESS?: string;
  /** Optional Aomi API origin. Defaults to https://aomi.chat. */
  readonly VITE_AOMI_BASE_URL?: string;
  /** Optional agent slug (`publisher/name`). Defaults to aomi/main. */
  readonly VITE_AOMI_AGENT?: string;
  /** Optional agent key. Leave unset for public guest chat. */
  readonly VITE_AOMI_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

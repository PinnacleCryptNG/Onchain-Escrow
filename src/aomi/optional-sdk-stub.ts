/**
 * Build-time stand-in for Para and Privy. Aomi imports them only when `auth`
 * selects that provider. This app uses guest chat and browser wallets, so the
 * import rejects and Aomi keeps going.
 */
throw new Error(
  'This optional Aomi wallet SDK is not bundled. Onchain Escrow uses guest chat and browser wallets.',
);

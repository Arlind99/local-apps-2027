export interface CryptoAddress {
  label: string;
  symbol?: string;
  address: string;
}

export interface DonateConfig {
  buyMeACoffeeUrl: string;
  kofiUrl: string;
  cryptoAddresses: CryptoAddress[];
}

/**
 * Centralized donation configuration shared by all apps in this monorepo.
 * Replace the placeholder URLs and wallet addresses with your real details.
 */
export const donateConfig: DonateConfig = {
  buyMeACoffeeUrl: 'https://buymeacoffee.com/your-username',
  kofiUrl: 'https://ko-fi.com/your-username',
  cryptoAddresses: [
    {
      label: 'Bitcoin',
      symbol: 'BTC',
      address: 'bc1qREPLACE_WITH_YOUR_BTC_ADDRESS',
    },
    {
      label: 'Ethereum',
      symbol: 'ETH',
      address: '0xREPLACE_WITH_YOUR_ETH_ADDRESS',
    },
    {
      label: 'Solana',
      symbol: 'SOL',
      address: 'REPLACE_WITH_YOUR_SOL_ADDRESS',
    },
  ],
};

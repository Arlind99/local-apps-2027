export type AppTier = 'low' | 'medium' | 'high';

export interface PublishedApp {
  slug: string;
  week: number;
  title: {
    en: string;
    sq: string;
  };
  description: {
    en: string;
    sq: string;
  };
  category: {
    en: string;
    sq: string;
  };
  tier: AppTier;
  href: string;
}

export const publishedApps: PublishedApp[] = [
  {
    slug: 'w01-sub-tracker',
    week: 1,
    title: {
      en: 'Sub Tracker',
      sq: 'Sub Tracker',
    },
    description: {
      en: 'Track monthly and yearly subscriptions, view grouped totals, and stay ahead of renewal dates.',
      sq: 'Ndiqni abonimet mujore dhe vjetore, shikoni totalet sipas monedhës dhe datat e rinovimit.',
    },
    category: {
      en: 'Finance',
      sq: 'Financa',
    },
    tier: 'low',
    href: './w01-sub-tracker/',
  },
];

export interface AdSenseConfig {
  publisherId: string;
  enabled: boolean;
  testMode: boolean;
  slots: {
    headerLeaderboard: string;
    inArticle: string;
    sidebarMedium: string;
    footerBanner: string;
    feedNative: string;
  };
}

export const ADSENSE_CONFIG: AdSenseConfig = {
  publisherId: 'ca-pub-9876543210123456',
  enabled: true,
  testMode: true, // safe simulated preview mode for development
  slots: {
    headerLeaderboard: '1092837465',
    inArticle: '2983746510',
    sidebarMedium: '3847561920',
    footerBanner: '4758692031',
    feedNative: '5869703142',
  },
};

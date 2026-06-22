export const config = {
  graphApiUrl: process.env.NEXT_PUBLIC_GRAPH_API_URL,
  adminUrl: process.env.NEXT_PUBLIC_ADMIN_URL,
  deployUrl: process.env.NEXT_PUBLIC_DEPLOY_URL,
  cookiePassword: process.env.SECRET_COOKIE_PASSWORD,

  oauth: {
    scope: 'read_orders,write_orders,read_products,read_inventories,write_inventories',
    clientId: process.env.NEXT_PUBLIC_CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    redirectUri: `${process.env.NEXT_PUBLIC_DEPLOY_URL}/api/oauth/callback/ikas`,
  },

  deepseekApiKey: process.env.DEEPSEEK_API_KEY,
  deepseekModel: process.env.DEEPSEEK_MODEL || 'deepseek-v4-flash',
  deepseekBaseUrl: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1',

  /** Vitrin adı: listStorefront içindeki name (örn. B2B, dev-cobitest) */
  targetStorefrontName: process.env.NEXT_PUBLIC_TARGET_STOREFRONT || 'B2B',
};

export type Config = typeof config;

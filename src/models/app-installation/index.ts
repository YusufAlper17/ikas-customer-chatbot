export interface AppInstallation {
  id: string;
  authorizedAppId: string;
  merchantId: string;
  storeName: string;
  salesChannelId?: string | null;
  storefrontScriptId?: string | null;
  widgetEnabled: boolean;
  onboardingCompletedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

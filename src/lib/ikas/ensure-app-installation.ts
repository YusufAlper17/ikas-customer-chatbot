import { getIkas } from '@/helpers/api-helpers';
import { AppInstallation } from '@/models/app-installation';
import { AppInstallationManager } from '@/models/app-installation/manager';
import { AuthToken } from '@/models/auth-token';
import { AuthTokenManager } from '@/models/auth-token/manager';
import { resolveStorefrontId } from '@/lib/storefront/resolve-storefront-id';

/**
 * Returns AppInstallation for the authorized app, creating it from ikas API if missing
 * (e.g. OAuth completed before AppInstallation model existed).
 */
export async function ensureAppInstallation(
  authToken: AuthToken,
  authorizedAppId: string,
): Promise<AppInstallation> {
  const existing = await AppInstallationManager.get(authorizedAppId);

  const ikasClient = getIkas(authToken);
  const merchantResponse = await ikasClient.queries.getMerchant();

  if (!merchantResponse.isSuccess || !merchantResponse.data?.getMerchant) {
    throw new Error('Merchant bilgisi alınamadı');
  }

  const merchant = merchantResponse.data.getMerchant;
  const storeName = merchant.storeName as string;

  const partialInstallation = existing ?? {
    authorizedAppId,
    merchantId: merchant.id!,
    storeName,
    salesChannelId: null,
  } as AppInstallation;

  const storefrontId = await resolveStorefrontId(authToken, partialInstallation);

  if (storefrontId && authToken.salesChannelId !== storefrontId) {
    await AuthTokenManager.put({ ...authToken, salesChannelId: storefrontId });
  }

  return AppInstallationManager.upsert({
    authorizedAppId,
    merchantId: merchant.id!,
    storeName,
    salesChannelId: storefrontId,
    storefrontScriptId: existing?.storefrontScriptId,
    widgetEnabled: existing?.widgetEnabled,
  });
}

import { config } from '@/globals/config';
import { getIkas } from '@/helpers/api-helpers';
import { AppInstallation } from '@/models/app-installation';
import { AuthToken } from '@/models/auth-token';

type StorefrontRow = {
  id: string;
  name?: string;
  type?: string;
  salesChannelId?: string;
  domains?: Array<{ name?: string }>;
};

function normalizeName(value?: string): string {
  return (value || '').trim().toLowerCase();
}

async function listStorefronts(authToken: AuthToken): Promise<StorefrontRow[]> {
  const ikasClient = getIkas(authToken);
  const response = await ikasClient.queries.listStorefront();
  if (!response.isSuccess || !response.data?.listStorefront) return [];
  return response.data.listStorefront;
}

/**
 * Resolves the storefront ID required by createStorefrontJSScript.
 * Target is controlled by NEXT_PUBLIC_TARGET_STOREFRONT (default: B2B).
 */
export async function resolveStorefrontId(
  authToken: AuthToken,
  installation?: AppInstallation,
): Promise<string | null> {
  const storefronts = await listStorefronts(authToken);
  if (!storefronts.length) return null;

  const targetName = normalizeName(config.targetStorefrontName);
  if (targetName) {
    const target = storefronts.find((s) => normalizeName(s.name) === targetName);
    if (target?.id) return target.id;
  }

  const merchantName = normalizeName(installation?.storeName);
  if (merchantName) {
    const byMerchant = storefronts.find((s) => normalizeName(s.name) === merchantName);
    if (byMerchant?.id) return byMerchant.id;
  }

  return storefronts[0]?.id ?? null;
}

export async function resolveStorefrontUrl(
  authToken: AuthToken,
  installation?: AppInstallation,
): Promise<{ storefrontId: string | null; storefrontName: string | null; storefrontUrl: string }> {
  const storefronts = await listStorefronts(authToken);
  const storefrontId = await resolveStorefrontId(authToken, installation);
  const storefront = storefronts.find((s) => s.id === storefrontId);
  const domain = storefront?.domains?.find((d) => d.name)?.name;

  if (domain) {
    return {
      storefrontId,
      storefrontName: storefront?.name ?? null,
      storefrontUrl: domain.startsWith('http') ? domain : `https://${domain}`,
    };
  }

  const storeName = installation?.storeName || 'store';
  return {
    storefrontId,
    storefrontName: storefront?.name ?? config.targetStorefrontName,
    storefrontUrl: `https://${storeName}.myikas.com/admin/storefront/${storefrontId ?? ''}/settings`,
  };
}

import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth-helpers';
import { AuthTokenManager } from '@/models/auth-token/manager';
import { AppInstallationManager } from '@/models/app-installation/manager';
import { ensureAppInstallation } from '@/lib/ikas/ensure-app-installation';
import { resolveStorefrontUrl } from '@/lib/storefront/resolve-storefront-id';

export type InstallationStatusResponse = {
  storeName: string;
  targetStorefrontName?: string | null;
  widgetEnabled: boolean;
  storefrontScriptInstalled: boolean;
  storefrontScriptId?: string | null;
  onboardingCompleted: boolean;
  storefrontUrl: string;
};

export async function GET(request: NextRequest) {
  const user = getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const authToken = await AuthTokenManager.get(user.authorizedAppId);
  if (!authToken) return NextResponse.json({ error: 'Auth token not found' }, { status: 401 });

  let installation;
  try {
    installation = await ensureAppInstallation(authToken, user.authorizedAppId);
  } catch {
    return NextResponse.json({ error: 'Installation could not be initialized' }, { status: 500 });
  }

  const storefront = await resolveStorefrontUrl(authToken, installation);

  const data: InstallationStatusResponse = {
    storeName: installation.storeName,
    targetStorefrontName: storefront.storefrontName,
    widgetEnabled: installation.widgetEnabled,
    storefrontScriptInstalled: Boolean(installation.storefrontScriptId),
    storefrontScriptId: installation.storefrontScriptId,
    onboardingCompleted: Boolean(installation.onboardingCompletedAt),
    storefrontUrl: storefront.storefrontUrl,
  };

  return NextResponse.json({ data });
}

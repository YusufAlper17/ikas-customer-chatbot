import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth-helpers';
import { AuthTokenManager } from '@/models/auth-token/manager';
import { AppInstallationManager } from '@/models/app-installation/manager';
import { ensureAppInstallation } from '@/lib/ikas/ensure-app-installation';
import { getIkas } from '@/helpers/api-helpers';
import { installStorefrontWidget } from '@/lib/storefront/install-widget';
import { resolveStorefrontId, resolveStorefrontUrl } from '@/lib/storefront/resolve-storefront-id';

export async function POST(request: NextRequest) {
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

  const storefrontId = await resolveStorefrontId(authToken, installation);
  if (!storefrontId) {
    return NextResponse.json(
      { error: 'Vitrin kanalı bulunamadı. Uygulamayı mağazadan yeniden yetkilendirmeyi deneyin.' },
      { status: 400 },
    );
  }

  installation = await AppInstallationManager.upsert({
    authorizedAppId: user.authorizedAppId,
    merchantId: installation.merchantId,
    storeName: installation.storeName,
    salesChannelId: storefrontId,
    storefrontScriptId: installation.storefrontScriptId,
    widgetEnabled: installation.widgetEnabled,
  });

  const result = await installStorefrontWidget({
    ikasClient: getIkas(authToken),
    authorizedAppId: user.authorizedAppId,
    storeName: installation.storeName,
    storefrontId,
    recreate: true,
  });

  if (result.success && result.scriptId) {
    await AppInstallationManager.setStorefrontScriptId(user.authorizedAppId, result.scriptId);
    return NextResponse.json({ data: { success: true, storefrontScriptId: result.scriptId } });
  }

  return NextResponse.json({ error: result.error || 'Reinstall failed' }, { status: 500 });
}

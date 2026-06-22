import { config } from '@/globals/config';
import { ikasAdminGraphQLAPIClient, StorefrontJSScriptContentTypeEnum } from '@/lib/ikas-client/generated/graphql';
import { AuthToken } from '@/models/auth-token';
import { AppInstallationManager } from '@/models/app-installation/manager';
import { resolveStorefrontId } from '@/lib/storefront/resolve-storefront-id';

const WIDGET_SCRIPT_NAME = 'Cobi Chatbot';

function buildScriptContent(authorizedAppId: string, storeName: string): string {
  const appUrl = (config.deployUrl || config.oauth.redirectUri.replace('/api/oauth/callback/ikas', '')).replace(/\/$/, '');
  const params = new URLSearchParams({
    authorizedAppId,
    storeName,
    appUrl,
  });
  const scriptSrc = `${appUrl}/cobi-widget.js?${params.toString()}`;
  return `<script src="${scriptSrc}"></script>`;
}

export async function installStorefrontWidget(params: {
  ikasClient: ikasAdminGraphQLAPIClient<AuthToken>;
  authorizedAppId: string;
  storeName: string;
  storefrontId: string;
  recreate?: boolean;
}): Promise<{ success: boolean; scriptId?: string; error?: string }> {
  const { ikasClient, authorizedAppId, storeName, storefrontId, recreate = false } = params;

  if (!storefrontId) {
    return { success: false, error: 'storefrontId missing' };
  }

  const scriptContent = buildScriptContent(authorizedAppId, storeName);
  const existing = await AppInstallationManager.get(authorizedAppId);

  try {
    if (recreate) {
      const deleteResponse = await ikasClient.mutations.deleteStorefrontJSScript();
      if (!deleteResponse.isSuccess) {
        return { success: false, error: 'deleteStorefrontJSScript failed' };
      }
    }

    if (!recreate && existing?.storefrontScriptId) {
      const response = await ikasClient.mutations.updateStorefrontJSScript({
        input: {
          id: existing.storefrontScriptId,
          name: WIDGET_SCRIPT_NAME,
          scriptContent,
          storefrontId,
          contentType: StorefrontJSScriptContentTypeEnum.SCRIPT,
        },
      });

      if (response.isSuccess && response.data?.updateStorefrontJSScript?.id) {
        return { success: true, scriptId: response.data.updateStorefrontJSScript.id };
      }
      return { success: false, error: 'updateStorefrontJSScript failed' };
    }

    const response = await ikasClient.mutations.createStorefrontJSScript({
      input: {
        name: WIDGET_SCRIPT_NAME,
        scriptContent,
        storefrontId,
        contentType: StorefrontJSScriptContentTypeEnum.SCRIPT,
        isHighPriority: true,
      },
    });

    if (response.isSuccess && response.data?.createStorefrontJSScript?.id) {
      const scriptId = response.data.createStorefrontJSScript.id;
      await AppInstallationManager.setStorefrontScriptId(authorizedAppId, scriptId);
      return { success: true, scriptId };
    }

    return { success: false, error: 'createStorefrontJSScript failed' };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown storefront install error',
    };
  }
}

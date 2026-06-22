import { prisma } from '@/lib/prisma';
import { AppInstallation } from './index';

export class AppInstallationManager {
  private static toModel(db: {
    id: string;
    authorizedAppId: string;
    merchantId: string;
    storeName: string;
    salesChannelId: string | null;
    storefrontScriptId: string | null;
    widgetEnabled: boolean;
    onboardingCompletedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }): AppInstallation {
    return {
      id: db.id,
      authorizedAppId: db.authorizedAppId,
      merchantId: db.merchantId,
      storeName: db.storeName,
      salesChannelId: db.salesChannelId,
      storefrontScriptId: db.storefrontScriptId,
      widgetEnabled: db.widgetEnabled,
      onboardingCompletedAt: db.onboardingCompletedAt?.toISOString() ?? null,
      createdAt: db.createdAt.toISOString(),
      updatedAt: db.updatedAt.toISOString(),
    };
  }

  static async get(authorizedAppId: string): Promise<AppInstallation | undefined> {
    const row = await prisma.appInstallation.findUnique({ where: { authorizedAppId } });
    return row ? this.toModel(row) : undefined;
  }

  static async upsert(data: {
    authorizedAppId: string;
    merchantId: string;
    storeName: string;
    salesChannelId?: string | null;
    storefrontScriptId?: string | null;
    widgetEnabled?: boolean;
  }): Promise<AppInstallation> {
    const row = await prisma.appInstallation.upsert({
      where: { authorizedAppId: data.authorizedAppId },
      update: {
        merchantId: data.merchantId,
        storeName: data.storeName,
        salesChannelId: data.salesChannelId ?? undefined,
        storefrontScriptId: data.storefrontScriptId ?? undefined,
        widgetEnabled: data.widgetEnabled ?? true,
      },
      create: {
        authorizedAppId: data.authorizedAppId,
        merchantId: data.merchantId,
        storeName: data.storeName,
        salesChannelId: data.salesChannelId ?? undefined,
        storefrontScriptId: data.storefrontScriptId ?? undefined,
        widgetEnabled: data.widgetEnabled ?? true,
      },
    });
    return this.toModel(row);
  }

  static async setStorefrontScriptId(authorizedAppId: string, storefrontScriptId: string): Promise<AppInstallation> {
    const row = await prisma.appInstallation.update({
      where: { authorizedAppId },
      data: { storefrontScriptId },
    });
    return this.toModel(row);
  }

  static async completeOnboarding(authorizedAppId: string): Promise<AppInstallation> {
    const row = await prisma.appInstallation.update({
      where: { authorizedAppId },
      data: { onboardingCompletedAt: new Date() },
    });
    return this.toModel(row);
  }
}

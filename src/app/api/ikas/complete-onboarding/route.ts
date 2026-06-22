import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth-helpers';
import { AuthTokenManager } from '@/models/auth-token/manager';
import { AppInstallationManager } from '@/models/app-installation/manager';
import { ensureAppInstallation } from '@/lib/ikas/ensure-app-installation';

export async function POST(request: NextRequest) {
  const user = getUserFromRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const authToken = await AuthTokenManager.get(user.authorizedAppId);
  if (!authToken) return NextResponse.json({ error: 'Auth token not found' }, { status: 401 });

  try {
    await ensureAppInstallation(authToken, user.authorizedAppId);
  } catch {
    return NextResponse.json({ error: 'Installation could not be initialized' }, { status: 500 });
  }

  const installation = await AppInstallationManager.completeOnboarding(user.authorizedAppId);
  return NextResponse.json({ data: { success: true, onboardingCompletedAt: installation.onboardingCompletedAt } });
}

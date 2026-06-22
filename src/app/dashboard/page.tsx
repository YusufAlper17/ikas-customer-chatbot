'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppBridgeHelper } from '@ikas/app-helpers';
import { TokenHelpers } from '@/helpers/token-helpers';
import { ApiRequests } from '@/lib/api-requests';
import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard';
import Loading from '@/components/Loading';

export default function DashboardPage() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reinstalling, setReinstalling] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [status, setStatus] = useState({
    storeName: '',
    storefrontUrl: '',
    scriptInstalled: false,
    onboardingCompleted: false,
  });

  const loadStatus = useCallback(async (currentToken: string) => {
    const res = await ApiRequests.ikas.getInstallationStatus(currentToken);
    if (res.status === 200 && res.data?.data) {
      const d = res.data.data;
      setStatus({
        storeName: d.storeName,
        storefrontUrl: d.storefrontUrl,
        scriptInstalled: d.storefrontScriptInstalled,
        onboardingCompleted: d.onboardingCompleted,
      });
    }
  }, []);

  const initialize = useCallback(async () => {
    try {
      const fetchedToken = await TokenHelpers.getTokenForIframeApp();
      setToken(fetchedToken);
      if (fetchedToken) await loadStatus(fetchedToken);
    } finally {
      setLoading(false);
    }
  }, [loadStatus]);

  useEffect(() => {
    AppBridgeHelper.closeLoader();
  }, []);

  useEffect(() => {
    initialize();
  }, [initialize]);

  const handleReinstall = async () => {
    if (!token) return;
    setReinstalling(true);
    setActionError(null);
    try {
      const res = await ApiRequests.ikas.reinstallWidget(token);
      if (res.status !== 200) {
        const msg = (res.data as { error?: string })?.error || 'Widget yeniden kurulamadı.';
        setActionError(msg);
        return;
      }
      await loadStatus(token);
    } catch (error: unknown) {
      const axiosError = error as { response?: { data?: { error?: string } } };
      setActionError(axiosError.response?.data?.error || 'Widget yeniden kurulurken bir hata oluştu.');
    } finally {
      setReinstalling(false);
    }
  };

  const handleComplete = async () => {
    if (!token) return;
    await ApiRequests.ikas.completeOnboarding(token);
    await loadStatus(token);
  };

  if (loading) return <Loading />;
  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <p className="text-muted-foreground">Lütfen uygulamayı ikas admin panelinden açın.</p>
      </div>
    );
  }

  return (
    <>
      {actionError && (
        <div className="fixed left-1/2 top-4 z-50 max-w-md -translate-x-1/2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 shadow">
          {actionError}
        </div>
      )}
      <OnboardingWizard
        storeName={status.storeName}
        storefrontUrl={status.storefrontUrl}
        scriptInstalled={status.scriptInstalled}
        onboardingCompleted={status.onboardingCompleted}
        onReinstall={handleReinstall}
        onComplete={handleComplete}
        reinstalling={reinstalling}
      />
    </>
  );
}

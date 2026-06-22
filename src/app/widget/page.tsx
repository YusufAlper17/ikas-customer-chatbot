'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChatWidget } from '@/components/chatbot/ChatWidget';

function WidgetContent() {
  const searchParams = useSearchParams();
  const authorizedAppId = searchParams.get('authorizedAppId') ?? undefined;
  const storeName = searchParams.get('storeName') ?? undefined;

  if (!authorizedAppId) {
    return (
      <div className="flex h-screen items-center justify-center p-6 text-center text-sm text-muted-foreground">
        authorizedAppId parametresi gerekli.
      </div>
    );
  }

  return (
    <div className="h-screen bg-transparent">
      <ChatWidget authorizedAppId={authorizedAppId} storeName={storeName} />
    </div>
  );
}

export default function WidgetPage() {
  return (
    <Suspense>
      <WidgetContent />
    </Suspense>
  );
}

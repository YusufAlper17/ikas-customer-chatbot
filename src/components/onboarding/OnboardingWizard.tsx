'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { MessageCircle, Sparkles, Store, CheckCircle2, ExternalLink } from 'lucide-react';

interface OnboardingWizardProps {
  storeName: string;
  storefrontUrl: string;
  scriptInstalled: boolean;
  onboardingCompleted: boolean;
  onReinstall: () => Promise<void>;
  onComplete: () => Promise<void>;
  reinstalling: boolean;
}

const STEPS = ['Hoş geldiniz', 'Nasıl çalışır', 'Kurulum', 'Önizleme', 'Tamamlandı'];

export function OnboardingWizard({
  storeName,
  storefrontUrl,
  scriptInstalled,
  onboardingCompleted,
  onReinstall,
  onComplete,
  reinstalling,
}: OnboardingWizardProps) {
  const [step, setStep] = useState(onboardingCompleted ? 4 : 0);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-lg">
            <MessageCircle className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Cobi</h1>
            <p className="text-sm text-muted-foreground">Agentic mağaza asistanı</p>
          </div>
        </div>

        <div className="mb-8 flex gap-2">
          {STEPS.map((label, index) => (
            <div key={label} className={`h-1 flex-1 rounded-full ${index <= step ? 'bg-violet-600' : 'bg-slate-200'}`} />
          ))}
        </div>

        <Card className="border-0 shadow-xl">
          <CardContent className="p-8">
            {step === 0 && (
              <div className="space-y-4 text-center">
                <Sparkles className="mx-auto h-14 w-14 text-violet-600" />
                <h2 className="text-2xl font-semibold">Mağazanıza akıllı satış danışmanı</h2>
                <p className="text-muted-foreground">
                  Cobi, fiziksel mağazadaki satış görevlisi gibi müşterilerinizi dinler, ürün önerir, sayfalar arasında gezdirir ve
                  ödemeye kadar eşlik eder.
                </p>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold">Nasıl çalışır?</h2>
                <ul className="space-y-3 text-sm text-muted-foreground">
                  <li>1. Müşteri vitrinde sağ alttaki chatbot ile konuşur</li>
                  <li>2. AI ürün arar, kampanyaları gösterir, sayfaya yönlendirir</li>
                  <li>3. Sepete ekleme ve ödeme ekranına geçiş otomatik yapılır</li>
                </ul>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold">Vitrin kurulumu</h2>
                <div className={`rounded-xl border p-4 ${scriptInstalled ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'}`}>
                  <div className="flex items-center gap-2 font-medium">
                    {scriptInstalled ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : <Store className="h-5 w-5 text-amber-600" />}
                    {scriptInstalled ? 'Widget vitrine yüklendi' : 'Widget henüz yüklenmedi'}
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Kurulum sırasında otomatik olarak {storeName}.ikas.shop vitrinine eklenir.
                  </p>
                </div>
                {!scriptInstalled && (
                  <Button onClick={onReinstall} disabled={reinstalling}>
                    {reinstalling ? 'Kuruluyor...' : "Widget'ı yeniden kur"}
                  </Button>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4 text-center">
                <h2 className="text-xl font-semibold">Canlı önizleme</h2>
                <p className="text-muted-foreground">Mağaza vitrininizi açıp sağ alttaki chatbotu test edin.</p>
                <Button asChild variant="outline">
                  <a href={storefrontUrl} target="_blank" rel="noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    {storefrontUrl}
                  </a>
                </Button>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4 text-center">
                <CheckCircle2 className="mx-auto h-14 w-14 text-green-600" />
                <h2 className="text-2xl font-semibold">Kurulum tamamlandı!</h2>
                <p className="text-muted-foreground">
                  Cobi artık <strong>{storeName}</strong> mağazanızın vitrininde müşterilerinize hizmet veriyor.
                </p>
              </div>
            )}

            <div className="mt-8 flex justify-between">
              <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
                Geri
              </Button>
              {step < 4 ? (
                <Button onClick={() => setStep((s) => Math.min(4, s + 1))}>İleri</Button>
              ) : (
                !onboardingCompleted && <Button onClick={onComplete}>Kurulumu tamamla</Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

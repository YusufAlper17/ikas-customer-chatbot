'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { X, Minimize2, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ChatLauncher } from './ChatLauncher';
import { ChatMessageList, ChatMessage, dispatchClientActions } from './ChatMessageList';
import { ChatInput } from './ChatInput';
import { QuickReplies } from './QuickReplies';
import { ProductCardData } from './ProductCard';
import { ClientAction, PageContext } from '@/lib/storefront/client-actions';

const QUICK_REPLIES = ['Kırmızı şort', 'Kampanyalar', 'Sepetim', 'Ödemeye geç'];

interface ChatWidgetProps {
  className?: string;
  authorizedAppId?: string;
  storeName?: string;
}

export function ChatWidget({ className, authorizedAppId, storeName }: ChatWidgetProps) {
  const isStorefrontMode = Boolean(authorizedAppId);
  const [isOpen, setIsOpen] = useState(isStorefrontMode);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Merhaba! Size nasıl yardımcı olabilirim? Ürün arayabilir, kampanyaları görebilir veya mağazada gezinmenize yardımcı olabilirim.',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [pageContext, setPageContext] = useState<PageContext>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const data = event.data;
      if (data?.source === 'cobi-widget' && data.type === 'pageContext') {
        setPageContext(data.payload || {});
      }
    };
    window.addEventListener('message', handler);
    if (typeof window !== 'undefined' && window.self !== window.top) {
      window.parent.postMessage({ source: 'cobi-widget', type: 'ready' }, '*');
    }
    return () => window.removeEventListener('message', handler);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading) return;
      if (!isStorefrontMode) return;

      const userMessage: ChatMessage = {
        id: Date.now().toString(),
        role: 'user',
        content: text,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setInputValue('');
      setIsLoading(true);

      try {
        const conversationHistory = messages.map((msg) => ({ role: msg.role, content: msg.content }));
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
          'x-authorized-app-id': authorizedAppId!,
        };

        const response = await fetch('/api/chatbot', {
          method: 'POST',
          headers,
          body: JSON.stringify({ message: text, conversationHistory, pageContext }),
        });

        if (!response.ok) throw new Error('API error');

        const data = await response.json();
        if (data.clientActions?.length) {
          dispatchClientActions(data.clientActions as ClientAction[]);
        }

        const assistantMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.message || 'Yanıt oluşturulamadı.',
          uiType: data.uiType,
          uiData: data.uiData,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: 'Üzgünüm, bir hata oluştu. Lütfen tekrar deneyin.',
            timestamp: new Date(),
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [authorizedAppId, isLoading, isStorefrontMode, messages, pageContext],
  );

  const handleAddToCart = (variantId: string, quantity: number, product?: ProductCardData) => {
    dispatchClientActions([
      {
        type: 'addToCart',
        payload: { variantId, quantity, slug: product?.slug },
      },
    ]);
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        role: 'assistant',
        content: `✅ ${product?.name || 'Ürün'} sepete eklendi.`,
        timestamp: new Date(),
      },
    ]);
  };

  const handleNavigateProduct = (slug: string) => {
    if (!storeName) return;
    dispatchClientActions([
      {
        type: 'openProduct',
        payload: { url: `https://${storeName}.ikas.shop/products/${slug}`, slug },
      },
    ]);
  };

  const containerClass = isStorefrontMode ? 'fixed inset-0 z-50' : 'fixed bottom-6 right-6 z-50';
  const panelClass = isStorefrontMode ? 'h-full w-full' : 'w-96';

  if (!isOpen) {
    return (
      <div className={`${containerClass} ${className || ''} flex items-end justify-end p-4`}>
        <ChatLauncher onClick={() => setIsOpen(true)} />
      </div>
    );
  }

  return (
    <div className={`${containerClass} ${panelClass} ${className || ''}`}>
      <Card className={`flex h-full flex-col overflow-hidden shadow-2xl ${isStorefrontMode ? 'rounded-none' : 'rounded-2xl'}`}>
        <div className="flex items-center justify-between bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-white">
          <div>
            <h3 className="font-semibold">Cobi</h3>
            <p className="text-xs text-violet-100">Müşteri desteği</p>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-white hover:bg-white/20" onClick={() => setIsMinimized(!isMinimized)}>
              {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-white hover:bg-white/20" onClick={() => setIsOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {!isMinimized && (
          <>
            <ChatMessageList
              messages={messages}
              isLoading={isLoading}
              storeName={storeName}
              onAddToCart={handleAddToCart}
              onNavigateProduct={handleNavigateProduct}
            />
            <div ref={messagesEndRef} />
            <QuickReplies suggestions={QUICK_REPLIES} onSelect={sendMessage} disabled={isLoading} />
            <ChatInput
              value={inputValue}
              onChange={setInputValue}
              onSend={() => sendMessage(inputValue)}
              disabled={isLoading}
              inputRef={inputRef}
            />
          </>
        )}
      </Card>
    </div>
  );
}

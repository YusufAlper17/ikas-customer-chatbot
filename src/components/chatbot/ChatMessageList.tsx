'use client';

import { ProductCard, ProductCardData } from './ProductCard';
import { CampaignCard, CampaignCardData } from './CampaignCard';
import { ClientAction } from '@/lib/storefront/client-actions';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  uiType?: 'text' | 'product_cards' | 'campaign_cards';
  uiData?: ProductCardData[] | CampaignCardData[];
  timestamp: Date;
}

interface ChatMessageListProps {
  messages: ChatMessage[];
  isLoading: boolean;
  storeName?: string;
  onAddToCart: (variantId: string, quantity: number, product?: ProductCardData) => void;
  onNavigateProduct: (slug: string) => void;
}

export function ChatMessageList({ messages, isLoading, storeName, onAddToCart, onNavigateProduct }: ChatMessageListProps) {
  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      {messages.map((message) => (
        <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
          <div
            className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
              message.role === 'user' ? 'bg-violet-600 text-white' : 'border bg-white shadow-sm'
            }`}
          >
            <p className="whitespace-pre-wrap">{message.content}</p>

            {message.uiType === 'product_cards' && Array.isArray(message.uiData) && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {(message.uiData as ProductCardData[]).map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={(variantId, qty) => onAddToCart(variantId, qty ?? 1, product)}
                    onViewDetails={(_id, slug) => slug && onNavigateProduct(slug)}
                    className="w-full"
                  />
                ))}
              </div>
            )}

            {message.uiType === 'campaign_cards' && Array.isArray(message.uiData) && (
              <div className="mt-3 space-y-2">
                {(message.uiData as CampaignCardData[]).map((campaign) => (
                  <CampaignCard key={campaign.id} campaign={campaign} onViewCampaign={() => undefined} className="w-full" />
                ))}
              </div>
            )}

            <span className="mt-1 block text-xs opacity-60">
              {message.timestamp.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
      ))}

      {isLoading && (
        <div className="flex justify-start">
          <div className="rounded-2xl border bg-white px-4 py-3 shadow-sm">
            <div className="flex gap-1">
              <span className="h-2 w-2 animate-bounce rounded-full bg-violet-400" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-violet-400 [animation-delay:150ms]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-violet-400 [animation-delay:300ms]" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function dispatchClientActions(actions: ClientAction[]) {
  if (typeof window === 'undefined') return;
  const isInIframe = window.self !== window.top;
  actions.forEach((action) => {
    if (isInIframe) {
      window.parent.postMessage({ source: 'cobi-widget', type: 'clientAction', payload: action }, '*');
    } else if (action.payload?.url) {
      window.open(action.payload.url as string, '_blank');
    }
  });
}

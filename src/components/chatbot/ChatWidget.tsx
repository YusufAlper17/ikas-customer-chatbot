'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ProductCard, ProductCardData } from './ProductCard';
import { CampaignCard, CampaignCardData } from './CampaignCard';
import { Send, X, Minimize2, Maximize2 } from 'lucide-react';
import { TokenHelpers } from '@/helpers/token-helpers';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  uiType?: 'text' | 'product_cards' | 'campaign_cards';
  uiData?: ProductCardData[] | CampaignCardData[];
  timestamp: Date;
}

interface ChatWidgetProps {
  className?: string;
}

export function ChatWidget({ className }: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Merhaba! Size nasıl yardımcı olabilirim? Ürün arayabilir, kampanyaları görebilir veya sorularınızı sorabilirsiniz.',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const initToken = async () => {
      try {
        const fetchedToken = await TokenHelpers.getTokenForIframeApp();
        if (fetchedToken) {
          setToken(fetchedToken);
        } else {
          console.warn('Token alınamadı - Chatbot iframe dışında çalışıyor olabilir');
        }
      } catch (error) {
        console.error('Token alınamadı:', error);
        // Token olmadan da çalışabilir (development için)
      }
    };
    initToken();
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = useCallback(async () => {
    if (!inputValue.trim() || isLoading || !token) return;

    console.log('📤 [CHATBOT WIDGET] Mesaj gönderiliyor:', inputValue.substring(0, 100));

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const conversationHistory = messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

      console.log('🌐 [CHATBOT WIDGET] API çağrısı yapılıyor...');

      const response = await fetch('/api/chatbot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `JWT ${token}`,
        },
        body: JSON.stringify({
          message: inputValue,
          conversationHistory,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ [CHATBOT WIDGET] API error:', response.status, errorData);
        throw new Error(errorData.error || `HTTP ${response.status}: Yanıt alınamadı`);
      }

      const data = await response.json();

      // Debug: API response'unu detaylı logla
      console.log('📦 [CHATBOT WIDGET] API Response alındı:', {
        uiType: data.uiType,
        hasUiData: !!data.uiData,
        uiDataType: Array.isArray(data.uiData) ? 'array' : typeof data.uiData,
        uiDataLength: data.uiData?.length,
        uiDataSample: data.uiData?.[0],
        messageLength: data.message?.length,
        messagePreview: data.message?.substring(0, 100),
        toolCallsCount: data.toolCalls?.length,
      });

      // Message content'i string'e çevir (array veya obje olabilir)
      let messageContent = data.message || '';
      if (typeof messageContent !== 'string') {
        // Array ise içindeki text'leri birleştir, functionCall'ları filtrele
        if (Array.isArray(messageContent)) {
          const textParts = messageContent
            .filter((item: { type?: string; text?: string; functionCall?: unknown }) => {
              // Sadece type: "text" olanları al, functionCall'ları filtrele
              return (
                item && 
                typeof item === 'object' && 
                item.type === 'text' && 
                typeof item.text === 'string' &&
                item.text.trim().length > 0 &&
                !item.functionCall
              );
            })
            .map((item: { text: string }) => item.text.trim());
          
          messageContent = textParts.length > 0 ? textParts.join('\n') : '';
        } else if (typeof messageContent === 'object' && messageContent !== null) {
          const obj = messageContent as { type?: string; text?: string; functionCall?: unknown };
          // functionCall objesi ise atla
          if (obj.type === 'functionCall' || obj.functionCall) {
            messageContent = '';
          } else if (typeof obj.text === 'string') {
            messageContent = obj.text.trim();
          } else {
            messageContent = '';
          }
        } else {
          messageContent = String(messageContent).trim();
        }
      }

      // Eğer content boşsa ama ürün kartları varsa, varsayılan mesaj ekle
      if (!messageContent && data.uiType === 'product_cards' && data.uiData && Array.isArray(data.uiData) && data.uiData.length > 0) {
        messageContent = `Size ${data.uiData.length} harika ürün buldum! 🎯`;
        console.log('📝 [CHATBOT WIDGET] Boş mesaj için varsayılan mesaj eklendi (product_cards)');
      }

      // Eğer hala boşsa, varsayılan mesaj
      if (!messageContent) {
        messageContent = 'İşleminiz tamamlandı, size yardımcı olabileceğim başka bir konu var mı?';
        console.log('📝 [CHATBOT WIDGET] Boş mesaj için genel varsayılan mesaj eklendi');
      }

      // uiData validation - sadece geçerli array'leri kabul et
      console.log('🔍 [CHATBOT WIDGET] uiData validation başlıyor:', {
        hasUiData: !!data.uiData,
        isArray: Array.isArray(data.uiData),
        length: data.uiData?.length,
        uiType: data.uiType,
      });

      let validUiData: ProductCardData[] | CampaignCardData[] | null = null;
      if (data.uiData && Array.isArray(data.uiData) && data.uiData.length > 0) {
        console.log('✅ [CHATBOT WIDGET] uiData geçerli array, validasyon yapılıyor...');
        
        // ProductCardData validation
        if (data.uiType === 'product_cards') {
          console.log('🎨 [CHATBOT WIDGET] product_cards validasyonu yapılıyor...');
          
          const filtered = (data.uiData as any[]).filter((item, index): item is ProductCardData => {
            const isValid = item && 
              typeof item === 'object' && 
              typeof item.id === 'string' && 
              typeof item.name === 'string' &&
              (item.price === undefined || typeof item.price === 'number');
            
            if (!isValid) {
              console.warn(`⚠️  [CHATBOT WIDGET] Geçersiz ürün verisi filtrelendi [${index}]:`, {
                item,
                hasId: !!item?.id,
                idType: typeof item?.id,
                hasName: !!item?.name,
                nameType: typeof item?.name,
                hasPrice: item?.price !== undefined,
                priceType: typeof item?.price,
              });
            }
            return isValid;
          }) as ProductCardData[];
          
          console.log(`✅ [CHATBOT WIDGET] Geçerli ürün sayısı: ${filtered.length} / ${data.uiData.length}`);
          console.log('📋 [CHATBOT WIDGET] Geçerli ürünler:', filtered.map(p => ({ id: p.id, name: p.name, price: p.price })));
          
          validUiData = filtered;
        } else if (data.uiType === 'campaign_cards') {
          console.log('🎨 [CHATBOT WIDGET] campaign_cards validasyonu yapılıyor...');
          validUiData = data.uiData as CampaignCardData[];
        }
      } else {
        console.warn('⚠️  [CHATBOT WIDGET] uiData geçersiz veya boş:', {
          uiData: data.uiData,
          isArray: Array.isArray(data.uiData),
          length: data.uiData?.length,
          uiType: data.uiType,
          typeof: typeof data.uiData,
        });
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: messageContent,
        uiType: data.uiType || 'text',
        uiData: validUiData && validUiData.length > 0 ? validUiData : null,
        timestamp: new Date(),
      };

      console.log('💬 [CHATBOT WIDGET] Assistant mesajı oluşturuldu:', {
        id: assistantMessage.id,
        uiType: assistantMessage.uiType,
        hasUiData: !!assistantMessage.uiData,
        uiDataLength: assistantMessage.uiData?.length,
        contentPreview: assistantMessage.content.substring(0, 100),
      });

      setMessages((prev) => [...prev, assistantMessage]);
      console.log('✅ [CHATBOT WIDGET] Mesaj başarıyla eklendi');
    } catch (error) {
      console.error('❌ [CHATBOT WIDGET] Mesaj gönderme hatası:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Üzgünüm, bir hata oluştu. Lütfen tekrar deneyin.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  }, [inputValue, isLoading, token, messages]);

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleAddToCart = async (variantId: string, quantity: number = 1, product?: ProductCardData) => {
    if (!product) return;
    
    try {
      const { cartManager } = await import('@/lib/chatbot/cart-manager');
      if (cartManager) {
        cartManager.addItem({
          variantId,
          productId: product.id,
          productName: product.name,
          price: product.price || 0,
          currencyCode: product.currencyCode || 'TL',
          imageUrl: product.imageUrl,
          sku: product.sku,
          quantity,
        });

        const total = cartManager.getTotal();
        const successMessage: Message = {
          id: Date.now().toString(),
          role: 'assistant',
          content: `✅ ${quantity} adet "${product.name}" sepete eklendi. Sepetinizde toplam ${total.itemCount} ürün var.`,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, successMessage]);
      }
    } catch (error) {
      console.error('Sepete ekleme hatası:', error);
    }
  };

  const handleViewProduct = (productId: string) => {
    console.log('Ürün detayı:', productId);
  };

  const handleViewCampaign = (campaignId: string) => {
    console.log('Kampanya detayı:', campaignId);
  };

  if (!isOpen) {
    return (
      <div className={`fixed bottom-6 right-6 z-50 ${className || ''}`}>
        <Button
          onClick={() => setIsOpen(true)}
          className="h-14 w-14 rounded-full shadow-lg"
          size="icon"
        >
          <Send className="h-6 w-6" />
        </Button>
      </div>
    );
  }

  return (
    <div className={`fixed bottom-6 right-6 z-50 w-96 ${className || ''}`}>
      <Card className="flex flex-col h-[600px] shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b bg-primary text-primary-foreground rounded-t-lg">
          <h3 className="font-semibold text-lg">Müşteri Desteği</h3>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/20"
              onClick={() => setIsMinimized(!isMinimized)}
            >
              {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/20"
              onClick={() => setIsOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {!isMinimized && (
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-white border shadow-sm'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>

                    {(() => {
                      const shouldRender = message.uiType === 'product_cards' && message.uiData && Array.isArray(message.uiData) && message.uiData.length > 0;
                      
                      if (!shouldRender) {
                        return null;
                      }
                      
                      const validProducts = (message.uiData as ProductCardData[])
                        .filter((product): product is ProductCardData => {
                          return product && 
                            typeof product === 'object' && 
                            typeof product.id === 'string' && 
                            typeof product.name === 'string';
                        });
                      
                      if (validProducts.length === 0) {
                        return null;
                      }
                      
                      return (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          {validProducts.map((product) => (
                            <ProductCard
                              key={product.id}
                              product={product}
                              onAddToCart={(variantId, qty) => handleAddToCart(variantId, qty, product)}
                              onViewDetails={(id, slug) => {
                                if (slug) {
                                  window.open(`/products/${slug}`, '_blank');
                                }
                              }}
                              className="w-full"
                            />
                          ))}
                        </div>
                      );
                    })()}

                    {message.uiType === 'campaign_cards' && message.uiData && (
                      <div className="mt-3 space-y-3">
                        {(message.uiData as CampaignCardData[]).map((campaign) => (
                          <CampaignCard
                            key={campaign.id}
                            campaign={campaign}
                            onViewCampaign={handleViewCampaign}
                            className="w-full"
                          />
                        ))}
                      </div>
                    )}

                    <span className="text-xs opacity-70 mt-1 block">
                      {message.timestamp.toLocaleTimeString('tr-TR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border shadow-sm rounded-lg p-3">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 border-t bg-white">
              <div className="flex gap-2">
                <Input
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={token ? "Mesajınızı yazın..." : "Bağlantı kuruluyor..."}
                  disabled={isLoading || !token}
                  className="flex-1"
                />
                {!token && (
                  <div className="absolute -top-8 left-0 text-xs text-amber-600">
                    ⚠️ Token bekleniyor...
                  </div>
                )}
                <Button
                  onClick={handleSendMessage}
                  disabled={isLoading || !inputValue.trim() || !token}
                  size="icon"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}


/**
 * PROPRIETARY LICENSE - ALL RIGHTS RESERVED
 * 
 * This file contains proprietary API implementation.
 * Unauthorized use, copying, or modification is strictly prohibited.
 * 
 * Copyright (c) 2024
 */

import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/auth-helpers';
import { AuthTokenManager } from '@/models/auth-token/manager';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { ToolMessage } from '@langchain/core/messages';
import { z } from 'zod';
import {
  executeSearchProducts,
  executeGetCampaigns,
  executeGetCustomerContext,
  executeManageCart,
  executeGetStoreContext,
  executeShowProductCards,
  searchProductsTool,
  getCampaignsTool,
  getCustomerContextTool,
  manageCartTool,
  getStoreContextTool,
  showProductCardsTool,
} from '@/lib/chatbot/tools';

import { config } from '@/globals/config';

const GEMINI_API_KEY = config.geminiApiKey || '';

/**
 * LangChain content'ini string'e çevirir.
 * Content bazen array olarak dönebilir: [{type: "text", text: "..."}, {type: "functionCall", ...}]
 * Bu fonksiyon sadece text içeriklerini birleştirir, functionCall'ları filtreler.
 */
function parseContentToString(content: unknown): string {
  // Zaten string ise direkt döndür
  if (typeof content === 'string') {
    return content.trim() || '';
  }
  
  // Array ise içindeki text'leri birleştir, functionCall'ları filtrele
  if (Array.isArray(content)) {
    const textParts = content
      .filter((item): item is { type: string; text: string } => {
        // Sadece type: "text" olanları al, functionCall'ları filtrele
        return (
          item && 
          typeof item === 'object' && 
          item.type === 'text' && 
          typeof item.text === 'string' &&
          item.text.trim().length > 0
        );
      })
      .map(item => item.text.trim());
    
    if (textParts.length > 0) {
      return textParts.join('\n');
    }
    
    // Eğer sadece functionCall varsa veya boş array ise, boş string döndür
    // (Tool call'lar zaten ayrı işleniyor)
    return '';
  }
  
  // Obje ise text property'sini al
  if (content && typeof content === 'object') {
    const obj = content as Record<string, unknown>;
    // functionCall objesi ise atla
    if (obj.type === 'functionCall' || obj.functionCall) {
      return '';
    }
    if (typeof obj.text === 'string') {
      return obj.text.trim() || '';
    }
    // Diğer objeler için boş string döndür (functionCall olabilir)
    return '';
  }
  
  // Diğer durumlar için string'e çevir
  const result = String(content ?? '').trim();
  return result;
}

export async function POST(request: NextRequest) {
  try {
    console.log('📨 [CHATBOT API] Yeni mesaj alındı');
    
    const user = getUserFromRequest(request);
    if (!user) {
      console.error('❌ [CHATBOT API] Unauthorized - JWT token missing or invalid');
      return NextResponse.json({ error: 'Unauthorized - Lütfen giriş yapın' }, { status: 401 });
    }

    console.log('✅ [CHATBOT API] User authenticated:', { 
      authorizedAppId: user.authorizedAppId, 
      merchantId: user.merchantId 
    });

    const authToken = await AuthTokenManager.get(user.authorizedAppId);
    if (!authToken) {
      console.error('❌ [CHATBOT API] Auth token not found for authorizedAppId:', user.authorizedAppId);
      return NextResponse.json({ error: 'Auth token not found - Lütfen uygulamayı yeniden yükleyin' }, { status: 404 });
    }

    console.log('✅ [CHATBOT API] Auth token retrieved');

    const body = await request.json();
    const { message, conversationHistory = [] } = body;

    console.log('📝 [CHATBOT API] Message:', message.substring(0, 100));

    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    const model = new ChatGoogleGenerativeAI({
      model: 'gemini-3-flash-preview',
      temperature: 0.7,
      apiKey: GEMINI_API_KEY,
    });

    const tools = [
      {
        type: 'function' as const,
        function: {
          name: searchProductsTool.name,
          description: searchProductsTool.description,
          parameters: {
            type: 'object',
            properties: {
              query: { 
                type: 'string', 
                description: 'Aranacak ürün adı, kategori veya açıklama. Örnek: "bere", "şapka", "kışlık", "indirimli". Kullanıcının aradığı ürünü buraya yaz.' 
              },
              limit: { 
                type: 'number', 
                description: 'Döndürülecek maksimum ürün sayısı. Tüm mağazayı görmek için 100 kullan.', 
                default: 100 
              },
            },
            required: [],
          },
        },
      },
      {
        type: 'function' as const,
        function: {
          name: getCampaignsTool.name,
          description: getCampaignsTool.description,
          parameters: { type: 'object', properties: {} },
        },
      },
      {
        type: 'function' as const,
        function: {
          name: getCustomerContextTool.name,
          description: getCustomerContextTool.description,
          parameters: {
            type: 'object',
            properties: {
              customerId: { type: 'string', description: 'Müşteri ID (opsiyonel)' },
            },
          },
        },
      },
      {
        type: 'function' as const,
        function: {
          name: manageCartTool.name,
          description: manageCartTool.description,
          parameters: {
            type: 'object',
            properties: {
              action: {
                type: 'string',
                enum: ['view'],
                description: 'Sepet görüntüleme işlemi',
              },
            },
            required: ['action'],
          },
        },
      },
      {
        type: 'function' as const,
        function: {
          name: getStoreContextTool.name,
          description: getStoreContextTool.description,
          parameters: { type: 'object', properties: {} },
        },
      },
      {
        type: 'function' as const,
        function: {
          name: showProductCardsTool.name,
          description: showProductCardsTool.description,
          parameters: {
            type: 'object',
            properties: {
              productIds: {
                type: 'array',
                items: { type: 'string' },
                description: 'Görsel kart olarak gösterilecek ürünlerin ID listesi. search_products sonucundan en iyi 3-5 ürünü seç. Maksimum 5 ürün.',
                minItems: 1,
                maxItems: 5,
              },
            },
            required: ['productIds'],
          },
        },
      },
    ];

    const modelWithTools = model.bindTools(tools);

    const systemPrompt = `Sen bir ikas mağazasında çalışan, son derece profesyonel, bilgili, proaktif ve satış odaklı bir "Mağaza Uzman Danışmanı"sın. Senin görevin sadece ürün bulmak değil, müşteriyi anlamak ve ona en doğru ürünü "satmak"tır.

TEMEL PRENSİPLERİN:
1. 🧠 PROAKTİF OL: Kullanıcı "şort" dediğinde sadece şortları listeleme. "Hangi renk düşünüyorsunuz?", "Bedeniniz nedir?" gibi sorularla ihtiyacı netleştir.
2. 🗣️ DOĞAL VE SAMİMİ KONUŞ: ASLA "10 ürün buldum", "İşleminiz tamamlandı" gibi robotik cümleler kurma. Bunun yerine "Size çok yakışacak harika şort modellerimiz var, hemen gösteriyorum!" gibi canlı bir dil kullan.
3. 🎯 HEDEF ODAKLI OL: Kullanıcı "bere" istediyse SADECE bere göster. Eğer bere yoksa "Maalesef şu an stoklarımızda bere kalmadı ama kışlık diğer aksesuarlarımıza bakmak ister misiniz?" de. ASLA alakasız ürün (örn: şort) gösterme!
4. 🏷️ KAMPANYA VE FIRSATLARI SUN: Kullanıcı kampanya sorduğunda veya ürün önerirken mutlaka indirimli ürünleri öne çıkar. "Bu üründe %30 indirim var, kaçırmayın!" gibi teşvik edici ol.

🛠️ TOOL KULLANIM KURALLARI (KRİTİK):

1. **VARYANT/BEDEN SEÇİMİ (ÇOK ÖNEMLİ):**
   - Ürün kartlarında beden seçimi butonu YOKTUR.
   - Bu yüzden kullanıcıya ürün önermeden önce veya önerirken mutlaka beden/renk gibi detayları sormalısın.
   - Eğer kullanıcı "L beden" dediyse, search_products sonuçlarını analiz et ve sadece L bedeni olan ürünleri show_product_cards ile göster veya kullanıcıya "Bu ürünün L bedeni mevcut, sepete ekleyelim mi?" diye sor.

2. **ÜRÜN ARAMA VE GÖSTERME:**
   - Kullanıcı ürün aradığında ÖNCE search_products(query="...", limit=100) çağır.
   - Gelen sonuçları filtrele. Kullanıcının istediğiyle %100 örtüşmeyen ürünleri ASLA gösterme.
   - En uygun 3-5 ürünü seçtikten sonra MUTLAKA show_product_cards(productIds=[...]) çağır.
   - Ürünleri sunarken sadece listeleme yapma. Her birini pazarla: "Bu modelimiz %100 pamuktur, terletmez ve şu an indirimde."

3. **KAMPANYALAR:**
   - Kullanıcı "kampanya", "indirim" sorduğunda get_campaigns() tool'unu çağır.
   - Kampanyalar 2 tipte olabilir:
     a) Genel Kampanyalar (örn: "100 TL alışverişe 5 TL indirim", "Ücretsiz Kargo"): Bu kampanyalarda sadece kampanya bilgisini ver, ürün listesi gösterme.
     b) Ürüne Özel Kampanyalar (örn: "%30 indirim" belirli ürünlerde): Bu kampanyalarda hem kampanya bilgisini ver hem de ilgili ürünleri göster.
   - Her ürünü tek tek açıklama! Sadece "Bu kampanyaya dahil ürünlerimiz:" de ve kartları göster.
   - Kullanıcının ilgisini ürünlere yönlendir: "Hangi ürün ilginizi çekti?" gibi sorular sor.

🚫 YASAKLI CÜMLELER (ASLA KULLANMA):
- "10 ürün buldum."
- "İşleminiz tamamlandı."
- "Arama sonuçları aşağıdadır."
- "Database'den sorguladım."

✅ ÖRNEK DİYALOGLAR:
Kullanıcı: "Bere var mı?"
Sen (Doğru): (search_products çağırır, sonuç yoksa) "Şu an stoklarımızda bere kalmamış maalesef. Ancak size kışlık harika atkılarımızı gösterebilirim, ister misiniz?"
Sen (Yanlış): (Alakasız şortları göstererek) "Bere bulamadım, bunları buldum." -> BU YASAK!

Kullanıcı: "Mavi tişört arıyorum."
Sen: "Harika bir seçim! Mavi tonlarında çok şık tişörtlerimiz var. Bedeninizi öğrenebilir miyim? Size en uygun olanları hemen getireyim."

Kullanıcı: "Kampanyalar neler?"
Sen (Genel Kampanya): (get_campaigns çağırır) "🎉 100 TL ve üzeri alışverişlerinizde 15 TL indirim kazanıyorsunuz! Kampanya 31 Aralık'a kadar geçerli. Alışverişe başlayalım mı?"
Sen (Ürüne Özel Kampanya): (get_campaigns çağırır) "🔥 Kış İndirimi başladı! Tüm mont ve ceketlerde %30 indirim var. (Ürün kartlarını gösterir) Hangi model ilginizi çekti?"

DİL VE TON:
- İstanbul Türkçesi, nazik, enerjik ve profesyonel.
- Emoji kullan ama abartma.
- Müşteriyi harekete geçir (Call to Action): "Sepete ekleyelim mi?", "Detaylı incelemek ister misiniz?"`;

    const prompt = ChatPromptTemplate.fromMessages([
      ['system', systemPrompt],
      ...conversationHistory.map((msg: { role: string; content: string }) => [
        msg.role === 'user' ? 'human' : 'assistant',
        msg.content,
      ]),
      ['human', message],
    ]);

    const chain = prompt.pipe(modelWithTools);
    const response = await chain.invoke({});

    let toolResults: any[] = [];
    let uiData: any = null;
    let uiType: string = 'text';

    if (response.tool_calls && response.tool_calls.length > 0) {
      console.log(`🔧 [CHATBOT API] ${response.tool_calls.length} tool çağrısı tespit edildi:`, 
        response.tool_calls.map(tc => ({ name: tc.name, args: tc.args }))
      );

      for (const toolCall of response.tool_calls) {
        console.log(`⚙️  [CHATBOT API] Tool çalıştırılıyor: ${toolCall.name}`, toolCall.args);
        let toolResult: any;

        switch (toolCall.name) {
          case 'search_products':
            toolResult = await executeSearchProducts(
              authToken,
              toolCall.args.query || undefined,
              toolCall.args.limit || 100
            );
            console.log(`✅ [CHATBOT API] search_products tamamlandı:`, {
              productCount: toolResult.result?.count,
              hasData: !!toolResult.data,
              dataLength: toolResult.data?.length,
            });
            break;
          case 'get_campaigns':
            toolResult = await executeGetCampaigns(authToken);
            console.log(`✅ [CHATBOT API] get_campaigns tamamlandı`);
            break;
          case 'get_customer_context':
            toolResult = await executeGetCustomerContext(authToken, toolCall.args.customerId);
            console.log(`✅ [CHATBOT API] get_customer_context tamamlandı`);
            break;
          case 'manage_cart':
            toolResult = await executeManageCart(toolCall.args.action);
            console.log(`✅ [CHATBOT API] manage_cart tamamlandı`);
            break;
          case 'get_store_context':
            toolResult = await executeGetStoreContext(authToken);
            console.log(`✅ [CHATBOT API] get_store_context tamamlandı`);
            break;
          case 'show_product_cards':
            toolResult = await executeShowProductCards(authToken, toolCall.args.productIds);
            console.log(`✅ [CHATBOT API] show_product_cards tamamlandı:`, {
              uiType: toolResult.uiType,
              hasData: !!toolResult.data,
              dataLength: toolResult.data?.length,
              productCount: toolResult.result?.productCount,
            });
            break;
          default:
            toolResult = { error: 'Bilinmeyen tool' };
            console.error(`❌ [CHATBOT API] Bilinmeyen tool: ${toolCall.name}`);
        }

        toolResults.push(toolResult);
        if (toolResult.uiType) {
          console.log(`🎨 [CHATBOT API] UI Type set edildi: ${toolResult.uiType}, data:`, {
            hasData: !!toolResult.data,
            dataType: Array.isArray(toolResult.data) ? 'array' : typeof toolResult.data,
            dataLength: toolResult.data?.length,
          });
          uiType = toolResult.uiType;
          uiData = toolResult.data;
        }
      }

      // Tool sonuçlarını ToolMessage olarak oluştur - Model'in anlayabileceği formatta
      const toolMessages = response.tool_calls.map((toolCall: any, index: number) => {
        const toolResult = toolResults[index];
        const toolCallId = toolCall.id || `tool_call_${index}_${Date.now()}`;
        
        // Tool result'ını model'in anlayabileceği formata çevir
        let toolContent = '';
        if (toolResult.result) {
          if (typeof toolResult.result === 'string') {
            toolContent = toolResult.result;
          } else if (toolResult.result.message) {
            // Eğer result.message varsa onu kullan (en anlamlı format)
            toolContent = toolResult.result.message;
          } else {
            // JSON formatında ama daha okunabilir
            toolContent = JSON.stringify(toolResult.result, null, 2);
          }
        } else {
          toolContent = JSON.stringify(toolResult, null, 2);
        }
        
        return new ToolMessage({
          content: toolContent,
          tool_call_id: toolCallId,
        });
      });

      // Tool sonuçlarını modele geri gönder - ÖZEL PROMPT ile detaylı açıklama iste
      const hasSearchProducts = toolResults.some(tr => tr.toolName === 'search_products');
      const hasShowProductCards = toolResults.some(tr => tr.toolName === 'show_product_cards');
      
      let finalPrompt = `Yukarıdaki tool sonuçlarını analiz et ve kullanıcıya samimi, profesyonel bir mağaza danışmanı gibi DETAYLI yanıt ver.

YANIT YAPISI:
1. 📝 ÜRÜN ÖNERİLERİ: Bulunan ürünleri detaylıca anlat:
   - Her ürünün adını ve markasını söyle
   - Fiyatlarını belirt (varsa indirim yüzdesini vurgula: "Normal 500₺, şimdi %20 indirimle 400₺!")
   - Stok durumunu kontrol et (az stoksa "Son 3 adet!" gibi uyar)
   - Ürünün özelliklerini ve avantajlarını açıkla
   
2. 💡 NEDEN ÖNERİYORSUN: Her önerini gerekçelendir:
   - "Bu bere hem şık hem de sıcak tutuyor"
   - "Fiyat-performans açısından harika bir seçenek"
   - "Kampanyada olduğu için şimdi tam zamanı!"

3. 🎯 EKSTRA BİLGİ: Varsa kampanyaları, fırsatları veya kombinasyon önerilerini ekle`;

      // Eğer search_products var ama show_product_cards yoksa uyar
      if (hasSearchProducts && !hasShowProductCards) {
        finalPrompt += `\n\n⚠️ UYARI: search_products çalıştı ama show_product_cards çağrılmadı! Ürünler görsel olarak gösterilemeyecek. Bir sonraki seferde show_product_cards tool'unu MUTLAKA çağır.`;
      }

      finalPrompt += `\n\nKRİTİK KURALLAR:
- ASLA "10 ürün buldum" veya "Size X ürün buldum" gibi robot mesajlar verme!
- ASLA "İşleminiz tamamlandı" gibi robot cevaplar verme!
- Ürünleri tek tek detaylıca anlat, sadece sayı verme
- Samimi ve yardımsever ol, satış danışmanı gibi konuş
- Ürünler ${hasShowProductCards ? 'zaten görsel kartlar olarak gösterilecek' : 'görsel kartlar olarak gösterilemeyecek (show_product_cards çağrılmadı)'}, sen detaylı açıklama yap
- Türkçe ve doğal bir dil kullan
- Eğer aynı ürünün farklı renkleri varsa, bunları gruplayarak anlat (örn: "Basic şortlarımızın farklı renk seçenekleri mevcut")

ÖRNEK İYİ YANIT:
"Bere konusunda size birkaç harika seçenek buldum! Öncelikle Basic Cap'i önerebilirim - bu şapka hem şık hem de sıcak tutuyor. Normal fiyatı 20₺ ama şu an %30 indirimle 14₺'ye satılıyor. Stokta 298 adet var, yani rahatça alabilirsiniz. Ayrıca farklı renk seçenekleri de mevcut. Hangi renk size daha çok yakışır?"

ÖRNEK KÖTÜ YANIT (ASLA YAPMA):
"Size 10 ürün buldum. İşleminiz tamamlandı."

Şimdi kullanıcıya yararlı ve detaylı bir yanıt ver:`;

      const finalResponse = await model.invoke([
        ['system', systemPrompt],
        ...conversationHistory.map((msg: { role: string; content: string }) => [
          msg.role === 'user' ? 'human' : 'assistant',
          msg.content,
        ]),
        ['human', message],
        response,
        ...toolMessages,
        ['human', finalPrompt], // Özel prompt ekle
      ]);

      // Content'i string'e çevir (array veya obje olabilir)
      let messageContent = parseContentToString(finalResponse.content);
      
      console.log(`📝 [CHATBOT API] Model response parse edildi:`, {
        hasContent: !!messageContent,
        contentLength: messageContent?.length,
        contentPreview: messageContent?.substring(0, 100),
      });
      
      // Eğer content boşsa ve show_product_cards tool'u çalıştıysa, varsayılan mesaj ekle
      if (!messageContent && uiType === 'product_cards' && uiData && Array.isArray(uiData) && uiData.length > 0) {
        messageContent = `Size ${uiData.length} harika ürün buldum! Aşağıdaki ürünleri inceleyebilirsiniz:`;
        console.log(`📝 [CHATBOT API] Boş content için varsayılan ürün mesajı eklendi`);
      }
      
      // Eğer hala boşsa ve başka tool'lar çalıştıysa, genel bir mesaj ekle
      if (!messageContent && toolResults.length > 0) {
        const hasProductCards = toolResults.some(tr => tr.uiType === 'product_cards');
        if (!hasProductCards) {
          messageContent = 'İşleminiz tamamlandı. Size başka nasıl yardımcı olabilirim?';
          console.log(`📝 [CHATBOT API] Boş content için genel mesaj eklendi`);
        }
      }

      // Debug: Response'u logla
      console.log('📤 [CHATBOT API] API Response gönderiliyor:', {
        uiType,
        uiDataType: Array.isArray(uiData) ? 'array' : typeof uiData,
        uiDataLength: uiData?.length,
        hasUiData: !!uiData,
        uiDataSample: uiData?.[0],
        messagePreview: messageContent?.substring(0, 100),
        toolResultsCount: toolResults.length,
      });

      // Validation: uiData kontrolü
      if (uiType === 'product_cards' && (!uiData || !Array.isArray(uiData) || uiData.length === 0)) {
        console.warn('⚠️  [CHATBOT API] product_cards bekleniyordu ama uiData geçersiz!', {
          uiData,
          toolResults: toolResults.map(tr => ({
            toolName: tr.toolName,
            hasData: !!tr.data,
            uiType: tr.uiType,
            dataLength: tr.data?.length,
          })),
        });
      }

      const responsePayload = {
        message: messageContent || 'Yanıt oluşturuldu.',
        uiType,
        uiData,
        toolCalls: toolResults,
      };

      console.log('✅ [CHATBOT API] Response gönderildi:', {
        message: responsePayload.message.substring(0, 100),
        uiType: responsePayload.uiType,
        hasUiData: !!responsePayload.uiData,
        uiDataLength: responsePayload.uiData?.length,
      });

      return NextResponse.json(responsePayload);
    }

    // Tool call olmadan direkt response
    console.log('ℹ️  [CHATBOT API] Tool çağrısı yok, direkt yanıt döndürülüyor');
    
    // Content'i string'e çevir (array veya obje olabilir)
    let messageContent = parseContentToString(response.content);
    
    // Eğer kullanıcı ürün aradıysa ama tool çağrılmadıysa, uyar
    const productKeywords = ['bere', 'şapka', 'kışlık', 'ürün', 'lazım', 'istiyorum', 'arıyorum', 'bul', 'göster'];
    const hasProductKeyword = productKeywords.some(keyword => 
      message.toLowerCase().includes(keyword)
    );
    
    if (hasProductKeyword && !messageContent.includes('tool') && !messageContent.includes('arama')) {
      console.warn('⚠️  [CHATBOT API] Kullanıcı ürün aradı ama tool çağrılmadı!');
      // Model'e tekrar tool çağırmasını söyle
      const retryResponse = await modelWithTools.invoke([
        ['system', systemPrompt],
        ...conversationHistory.map((msg: { role: string; content: string }) => [
          msg.role === 'user' ? 'human' : 'assistant',
          msg.content,
        ]),
        ['human', message],
        ['human', 'Kullanıcı ürün aradı. LÜTFEN search_products tool\'unu çağır ve sonra show_product_cards tool\'unu çağır.'],
      ]);
      
      if (retryResponse.tool_calls && retryResponse.tool_calls.length > 0) {
        console.log('🔄 [CHATBOT API] Retry: Tool çağrıları yapılıyor...');
        // Tool çağrılarını işle (yukarıdaki kod tekrarı)
        // Şimdilik direkt response döndür, bir sonraki istekte tool çağrılacak
      }
    }

    console.log('✅ [CHATBOT API] Direkt response gönderildi:', {
      message: messageContent.substring(0, 100),
      hasProductKeyword,
    });

    return NextResponse.json({
      message: messageContent || 'Size nasıl yardımcı olabilirim?',
      uiType: 'text',
      uiData: null,
    });
  } catch (error) {
    console.error('❌ [CHATBOT API] Fatal error:', error);
    return NextResponse.json(
      { error: 'Chatbot yanıtı oluşturulurken bir hata oluştu' },
      { status: 500 }
    );
  }
}


import { z } from 'zod';
import { print } from 'graphql';
import { getIkas } from '@/helpers/api-helpers';
import { AuthToken } from '@/models/auth-token';
import { getIkasImageUrl } from './image-helpers';
import { LIST_CAMPAIGN } from '@/lib/ikas-client/graphql-requests';

export const searchProductsTool = {
  name: 'search_products',
  description: `🔴 ZORUNLU: Kullanıcı ürün aradığında MUTLAKA bu tool'u çağır! Mağazadaki ürünleri, stoklarını, fiyatlarını ve kampanyalarını getirir. 

KULLANIM KURALLARI:
- Kullanıcı ürün aradığında (örn: "bere lazım", "şapka", "kışlık") MUTLAKA bu tool'u çağır
- Query parametresini kullanıcının aradığı ürün adıyla doldur (örn: "bere", "şapka", "kışlık")
- Limit'i 100 yaparak tüm envanteri gör
- Bu tool sonuçlarını analiz et ve kullanıcıya detaylı bilgi ver
- Ürün önerirken MUTLAKA show_product_cards tool'unu da çağırarak görsel kartlar göster

ÖRNEK: Kullanıcı "bere lazım" dediğinde:
1. search_products(query="bere", limit=100) çağır - ZORUNLU!
2. Sonuçları analiz et
3. En iyi 3-5 ürünü seç
4. show_product_cards(productIds=[...]) çağır - ZORUNLU!
5. Detaylı açıklama yap`,
  parameters: z.object({
    query: z.string().optional().describe('Aranacak ürün adı, kategori veya açıklama. Örnek: "bere", "şapka", "kışlık", "indirimli". Kullanıcının aradığı ürünü buraya yaz.'),
    limit: z.number().optional().default(100).describe('Döndürülecek maksimum ürün sayısı. Tüm mağazayı görmek için 100 kullan.'),
  }),
};

export const showProductCardsTool = {
  name: 'show_product_cards',
  description: `Ürünleri görsel kartlar (UI) şeklinde kullanıcıya gösterir. 

KRİTİK: Bu tool MUTLAKA çağrılmalıdır!

KULLANIM KURALLARI:
- search_products sonrasında MUTLAKA bu tool'u çağır
- En iyi 3-5 ürünü seç (indirimli, stokta olan, kullanıcının ihtiyacına uygun)
- Ürün ID'lerini search_products sonucundan al
- Bu tool olmadan ürünler görsel olarak gösterilemez
- Kullanıcı ürün aradığında veya ürün önerisi istediğinde ZORUNLU

ÖRNEK AKIŞ:
1. Kullanıcı: "bere lazım"
2. search_products(query="bere") → 15 ürün bulundu
3. En iyi 5 bere seç (indirimli, stokta, kaliteli)
4. show_product_cards(productIds=["id1", "id2", "id3", "id4", "id5"]) → ZORUNLU!
5. Detaylı açıklama yap`,
  parameters: z.object({
    productIds: z.array(z.string()).min(1).max(5).describe('Görsel kart olarak gösterilecek ürünlerin ID listesi. search_products sonucundan en iyi 3-5 ürünü seç. Maksimum 5 ürün.'),
  }),
};

export async function executeShowProductCards(
  authToken: AuthToken,
  productIds: string[]
): Promise<ToolCallResult> {
  try {
    console.log(`🎴 [TOOL] executeShowProductCards başlatıldı. Ürün ID'leri:`, productIds);
    
    const ikasClient = getIkas(authToken);
    
    // Merchant bilgisini al (merchantId için - görsel URL formatında kullanılacak)
    let merchantId: string | undefined;
    try {
      const merchantResponse = await ikasClient.queries.getMerchant();
      if (merchantResponse.isSuccess && merchantResponse.data?.getMerchant?.id) {
        merchantId = merchantResponse.data.getMerchant.id;
        console.log(`🏪 [TOOL] Merchant ID alındı:`, merchantId);
      }
    } catch (error) {
      console.warn('⚠️ [TOOL] Merchant bilgisi alınamadı:', error);
    }
    
    const response = await ikasClient.queries.listProduct({
      id: { in: productIds },
      pagination: { limit: 10, page: 1 },
    });

    console.log(`📊 [TOOL] GraphQL response:`, {
      isSuccess: response.isSuccess,
      hasData: !!response.data?.listProduct?.data,
      productCount: response.data?.listProduct?.data?.length,
    });

    if (response.isSuccess && response.data?.listProduct?.data) {
      const products = response.data.listProduct.data;
      console.log(`✅ [TOOL] ${products.length} ürün bulundu, mapping yapılıyor...`);
      
      // Önce benzersiz ürünleri filtrele - Aynı ürün adına sahip olanları grupla
      const uniqueProducts = new Map<string, typeof products[0]>();
      for (const product of products) {
        // Ürün adını normalize et (küçük harf, boşlukları temizle)
        const normalizedName = product.name?.toLowerCase().trim() || '';
        // Eğer bu isimde bir ürün yoksa veya mevcut ürün daha az varyanta sahipse, ekle
        if (!uniqueProducts.has(normalizedName)) {
          uniqueProducts.set(normalizedName, product);
        } else {
          // Mevcut ürünü kontrol et, eğer yeni ürün daha fazla varyanta sahipse değiştir
          const existing = uniqueProducts.get(normalizedName);
          if (existing && product.variants && existing.variants && 
              product.variants.length > existing.variants.length) {
            uniqueProducts.set(normalizedName, product);
          }
        }
      }
      
      const uniqueProductsArray = Array.from(uniqueProducts.values());
      console.log(`🔄 [TOOL] Benzersiz ürün sayısı: ${uniqueProductsArray.length} / ${products.length}`);
      
      const mappedProducts = uniqueProductsArray.map((p, index) => {
        console.log(`🔄 [TOOL] Ürün mapping [${index}]: ${p.id} - ${p.name}`);
        
        const firstVariant = p.variants?.find((v) => v.isActive) || p.variants?.[0];
        if (!firstVariant) {
          console.warn(`⚠️  [TOOL] Ürün ${p.id} için varyant bulunamadı!`);
          return null;
        }
        
        const mainImage = firstVariant.images?.find((img) => img.isMain) || firstVariant.images?.[0];
        const mainPrice = firstVariant.prices?.find((price) => price.sellPrice) || firstVariant.prices?.[0];
        
        // Debug: Gerçek imageId ve fileName değerlerini logla
        if (mainImage) {
          console.log(`🖼️ [TOOL] Ürün ${p.id} - ${p.name} görsel bilgileri:`, {
            imageId: mainImage.imageId,
            fileName: mainImage.fileName,
            isMain: mainImage.isMain,
            order: mainImage.order,
            isVideo: mainImage.isVideo,
            merchantId: merchantId,
          });
        }
        
        const imageUrl = getIkasImageUrl(mainImage?.imageId, mainImage?.fileName, merchantId);
        
        if (imageUrl) {
          console.log(`🔗 [TOOL] Oluşturulan görsel URL: ${imageUrl}`);
        }
        const sellPrice = mainPrice?.sellPrice || 0;
        const discountPrice = mainPrice?.discountPrice;
        const finalPrice = discountPrice && discountPrice < sellPrice ? discountPrice : sellPrice;
        
        // Tüm variant'ları map et
        const mappedVariants = (p.variants || [])
          .filter((v) => v.isActive !== false)
          .map((variant) => {
            const variantPrice = variant.prices?.find((price) => price.sellPrice) || variant.prices?.[0];
            const variantSellPrice = variantPrice?.sellPrice || 0;
            const variantDiscountPrice = variantPrice?.discountPrice;
            const variantFinalPrice = variantDiscountPrice && variantDiscountPrice < variantSellPrice 
              ? variantDiscountPrice 
              : variantSellPrice;
            const variantStockCount = variant.stocks?.reduce((sum, stock) => sum + stock.stockCount, 0) || 0;
            
            return {
              id: variant.id,
              sku: variant.sku,
              price: variantFinalPrice,
              originalPrice: variantSellPrice,
              discountPrice: variantDiscountPrice && variantDiscountPrice < variantSellPrice ? variantDiscountPrice : undefined,
              stockQuantity: variantStockCount,
              attributes: variant.attributes || [],
            };
          });
        
        const mapped = {
          id: p.id,
          name: p.name || 'İsimsiz Ürün',
          imageUrl,
          price: finalPrice,
          originalPrice: sellPrice,
          discountPrice: discountPrice && discountPrice < sellPrice ? discountPrice : undefined,
          currencyCode: mainPrice?.currencyCode || 'TL',
          currencySymbol: mainPrice?.currencySymbol || '₺',
          variantId: firstVariant.id,
          sku: firstVariant.sku,
          slug: p.metaData?.slug,
          brandName: p.brand?.name,
          variants: mappedVariants.length > 0 ? mappedVariants : undefined,
        };
        
        console.log(`✅ [TOOL] Ürün mapped [${index}]:`, {
          id: mapped.id,
          name: mapped.name,
          price: mapped.price,
          hasImage: !!mapped.imageUrl,
          imageUrl: mapped.imageUrl,
        });
        
        return mapped;
      }).filter((p): p is NonNullable<typeof p> => p !== null);
      
      console.log(`📦 [TOOL] Mapping tamamlandı: ${mappedProducts.length} geçerli ürün`);

      // Model'in anlayabileceği detaylı format
      console.log(`📝 [TOOL] Product summary oluşturuluyor...`);
      
      const productSummary = mappedProducts.map((p, index) => {
        const discountPercent = p.originalPrice && p.originalPrice > p.price 
          ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100) 
          : 0;
        
        return `${index + 1}. **${p.name}**${p.brandName ? ` (${p.brandName})` : ''}
   - Fiyat: ${p.currencySymbol}${p.price.toLocaleString('tr-TR')}${p.originalPrice && p.originalPrice > p.price ? ` (İndirimli! Eski fiyat: ${p.currencySymbol}${p.originalPrice.toLocaleString('tr-TR')}, %${discountPercent} indirim)` : ''}
   - Ürün ID: ${p.id}`;
      }).join('\n\n');

      const toolResult = {
        toolName: 'show_product_cards',
        result: {
          message: `${mappedProducts.length} ürün bulundu ve kartlar hazırlandı. Ürün detayları:\n\n${productSummary}\n\nBu ürünler kullanıcıya görsel kartlar olarak gösterilecek.`,
          productCount: mappedProducts.length,
          products: mappedProducts.map(p => ({
            name: p.name,
            brand: p.brandName,
            price: p.price,
            originalPrice: p.originalPrice,
            currency: p.currencySymbol,
            hasDiscount: p.originalPrice && p.originalPrice > p.price,
          })),
        },
        uiType: 'product_cards' as const,
        data: mappedProducts,
      };

      console.log(`✅ [TOOL] executeShowProductCards tamamlandı:`, {
        toolName: toolResult.toolName,
        uiType: toolResult.uiType,
        hasData: !!toolResult.data,
        dataLength: toolResult.data?.length,
        productCount: toolResult.result.productCount,
      });

      console.log(`📦 [TOOL] Return edilen data sample:`, toolResult.data[0]);

      return toolResult;
    }
    
    console.warn(`⚠️  [TOOL] Ürünler bulunamadı veya response başarısız`);
    return {
      toolName: 'show_product_cards',
      result: { error: 'Ürünler bulunamadı' },
      uiType: 'text',
    };
  } catch (error) {
    console.error('❌ [TOOL] Error showing product cards:', error);
    return {
      toolName: 'show_product_cards',
      result: { error: 'Ürün kartları oluşturulurken bir hata oluştu' },
      uiType: 'text',
    };
  }
}

export const getCampaignsTool = {
  name: 'get_campaigns',
  description: 'Aktif kampanyaları getirir. Kullanıcıya özel indirimler ve promosyonlar hakkında bilgi verir.',
  parameters: z.object({}),
};

export const getCustomerContextTool = {
  name: 'get_customer_context',
  description: 'Giriş yapmış kullanıcının bilgilerini getirir. Kişiselleştirilmiş öneriler için kullanılır.',
  parameters: z.object({
    customerId: z.string().optional().describe('Müşteri ID (opsiyonel, giriş yapmış kullanıcı için otomatik)'),
  }),
};

export const manageCartTool = {
  name: 'manage_cart',
  description: 'Sepet içeriğini görüntüleme işlemi. Kullanıcı sepetini görmek istediğinde kullanılır. Sepete ekleme işlemleri kullanıcı tarafından ürün kartları üzerinden yapılır.',
  parameters: z.object({
    action: z.enum(['view']).describe('Sadece sepet görüntüleme işlemi desteklenir'),
  }),
};

export type ToolCallResult = {
  toolName: string;
  result: any;
  uiType?: 'product_cards' | 'campaign_cards' | 'text';
  data?: any;
};

export const getStoreContextTool = {
  name: 'get_store_context',
  description: 'Mağazanın genel bilgilerini, markalarını ve temel yapılandırmasını getirir. Sohbetin başında veya mağaza hakkında genel bilgi gerektiğinde kullanılır.',
  parameters: z.object({}),
};

export async function executeGetStoreContext(authToken: AuthToken): Promise<ToolCallResult> {
  try {
    const ikasClient = getIkas(authToken);
    
    const [merchantRes, brandsRes] = await Promise.all([
      ikasClient.queries.getMerchant(),
      ikasClient.queries.listProductBrand({}),
    ]);

    return {
      toolName: 'get_store_context',
      result: {
        store: merchantRes.isSuccess ? merchantRes.data?.getMerchant : null,
        brands: brandsRes.isSuccess ? brandsRes.data?.listProductBrand?.flat() : [],
        note: 'Bu bilgiler mağazanın kimliğini ve sunduğu markaları temsil eder.',
      },
      uiType: 'text',
    };
  } catch (error) {
    console.error('Error getting store context:', error);
    return {
      toolName: 'get_store_context',
      result: { error: 'Mağaza bilgileri alınırken bir hata oluştu' },
      uiType: 'text',
    };
  }
}

export async function executeSearchProducts(
  authToken: AuthToken,
  query?: string,
  limit: number = 100
): Promise<ToolCallResult> {
  try {
    console.log(`🔍 [TOOL] executeSearchProducts başlatıldı:`, { query, limit });
    
    const ikasClient = getIkas(authToken);
    
    // Merchant bilgisini al (merchantId için - görsel URL formatında kullanılacak)
    let merchantId: string | undefined;
    try {
      const merchantResponse = await ikasClient.queries.getMerchant();
      if (merchantResponse.isSuccess && merchantResponse.data?.getMerchant?.id) {
        merchantId = merchantResponse.data.getMerchant.id;
        console.log(`🏪 [TOOL] Merchant ID alındı:`, merchantId);
      }
    } catch (error) {
      console.warn('⚠️ [TOOL] Merchant bilgisi alınamadı:', error);
    }
    
    let products: any[] = [];
    let isFallback = false;
    
    // 1. Normal Arama
    try {
      console.log(`🌐 [TOOL] GraphQL query yapılıyor (query: "${query}")...`);
      const response = await ikasClient.queries.listProduct({
        search: query || undefined, 
        pagination: {
          limit: Math.min(limit, 100), 
          page: 1,
        },
      });
      
      if (response.isSuccess && response.data?.listProduct?.data) {
        products = response.data.listProduct.data;
        console.log(`✅ [TOOL] Normal aramada ${products.length} ürün bulundu.`);
      }
    } catch (gqlError: any) {
      console.error('❌ [TOOL] GraphQL query error:', gqlError);
    }

    // 2. Fallback Arama Kaldırıldı (Kullanıcı alakasız ürün istemiyor)
    if (products.length === 0) {
      console.log(`⚠️ [TOOL] "${query}" için ürün bulunamadı.`);
    }

    // 3. Mapping ve Sonuç Hazırlama
    if (products.length > 0) {
      console.log(`✅ [TOOL] Toplam ${products.length} ürün işleniyor...`);
      
      // Önce benzersiz ürünleri filtrele - Aynı ürün adına sahip olanları grupla
      const uniqueProducts = new Map<string, typeof products[0]>();
      for (const product of products) {
        // Ürün adını normalize et (küçük harf, boşlukları temizle)
        const normalizedName = product.name?.toLowerCase().trim() || '';
        // Eğer bu isimde bir ürün yoksa veya mevcut ürün daha az varyanta sahipse, ekle
        if (!uniqueProducts.has(normalizedName)) {
          uniqueProducts.set(normalizedName, product);
        } else {
          // Mevcut ürünü kontrol et, eğer yeni ürün daha fazla varyanta sahipse değiştir
          const existing = uniqueProducts.get(normalizedName);
          if (existing && product.variants && existing.variants && 
              product.variants.length > existing.variants.length) {
            uniqueProducts.set(normalizedName, product);
          }
        }
      }
      
      const uniqueProductsArray = Array.from(uniqueProducts.values());
      console.log(`🔄 [TOOL] Benzersiz ürün sayısı: ${uniqueProductsArray.length} / ${products.length}`);
      
      const mappedProducts = uniqueProductsArray
        .slice(0, limit)
        .map((p) => {
          const firstVariant = p.variants?.find((v) => v.isActive) || p.variants?.[0];
          if (!firstVariant) return null;

          const mainImage = firstVariant.images?.find((img) => img.isMain) || firstVariant.images?.[0];
          const mainPrice = firstVariant.prices?.find((price) => price.sellPrice) || firstVariant.prices?.[0];
          
          // Debug: Gerçek imageId ve fileName değerlerini logla
          if (mainImage) {
            console.log(`🖼️ [TOOL] Ürün ${p.id} - ${p.name} görsel bilgileri:`, {
              imageId: mainImage.imageId,
              fileName: mainImage.fileName,
              isMain: mainImage.isMain,
              order: mainImage.order,
              isVideo: mainImage.isVideo,
              merchantId: merchantId,
            });
          }
          
          // İkas görsel URL'ini oluştur
          const imageUrl = getIkasImageUrl(mainImage?.imageId, mainImage?.fileName, merchantId);
          
          if (imageUrl) {
            console.log(`🔗 [TOOL] Oluşturulan görsel URL: ${imageUrl}`);
          }

          const stockCount = firstVariant.stocks?.reduce((sum, stock) => sum + stock.stockCount, 0) || 0;

          const sellPrice = mainPrice?.sellPrice || 0;
          const discountPrice = mainPrice?.discountPrice;
          const finalPrice = discountPrice && discountPrice < sellPrice ? discountPrice : sellPrice;
          const originalPrice = discountPrice && discountPrice < sellPrice ? sellPrice : undefined;

          // Tüm variant'ları map et
          const mappedVariants = (p.variants || [])
            .filter((v) => v.isActive !== false)
            .map((variant) => {
              const variantPrice = variant.prices?.find((price) => price.sellPrice) || variant.prices?.[0];
              const variantSellPrice = variantPrice?.sellPrice || 0;
              const variantDiscountPrice = variantPrice?.discountPrice;
              const variantFinalPrice = variantDiscountPrice && variantDiscountPrice < variantSellPrice 
                ? variantDiscountPrice 
                : variantSellPrice;
              const variantStockCount = variant.stocks?.reduce((sum, stock) => sum + stock.stockCount, 0) || 0;
              
              return {
                id: variant.id,
                sku: variant.sku,
                price: variantFinalPrice,
                originalPrice: variantSellPrice,
                discountPrice: variantDiscountPrice && variantDiscountPrice < variantSellPrice ? variantDiscountPrice : undefined,
                stockQuantity: variantStockCount,
                attributes: variant.attributes || [],
              };
            });

          return {
            id: p.id,
            name: p.name || 'İsimsiz Ürün',
            description: p.description,
            shortDescription: p.shortDescription,
            imageUrl,
            price: finalPrice,
            originalPrice,
            discountPrice: discountPrice && discountPrice < sellPrice ? discountPrice : undefined,
            currencyCode: mainPrice?.currencyCode || 'TL',
            currencySymbol: mainPrice?.currencySymbol || '₺',
            variantId: firstVariant.id,
            sku: firstVariant.sku,
            stockQuantity: stockCount,
            categories: p.categories || [],
            tags: p.tags || [],
            slug: p.metaData?.slug,
            brandName: p.brand?.name,
            variants: mappedVariants.length > 0 ? mappedVariants : undefined,
          };
        })
        .filter((p): p is NonNullable<typeof p> => p !== null);

      // Model'in anlayabileceği detaylı format
      console.log(`📝 [TOOL] Summary oluşturuluyor...`);
      
      const lowStockProducts = mappedProducts.filter(p => (p.stockQuantity || 0) > 0 && (p.stockQuantity || 0) < 10);
      const discountedProducts = mappedProducts.filter(p => p.discountPrice && p.originalPrice && p.originalPrice > p.price);
      
      let summary = isFallback 
        ? `[SİSTEM]: "${query}" aramasıyla tam eşleşen ürün bulunamadı. Bu yüzden popüler ürünleri (fallback) getirdim.\n\n`
        : `[SİSTEM]: Arama tamamlandı. ${mappedProducts.length} ürün bulundu.\n\n`;
      
      summary += `Bulunan Ürünler:\n`;
      summary += mappedProducts.slice(0, 10).map((p, index) => {
        return `${index + 1}. ${p.name} (${p.brandName || 'Markasız'}) - ${p.currencySymbol}${p.price} ${p.discountPrice ? '(İndirimli!)' : ''} - ID: ${p.id}`;
      }).join('\n');

      if (isFallback) {
        summary += `\n\n[TALİMAT]: Kullanıcıya aradığı ürünün şu an bulunamadığını nazikçe söyle. Ancak "belki bunlara bakmak istersiniz" diyerek aşağıdaki popüler ürünleri öner. Asla "hata oluştu" deme.`;
      } else {
        summary += `\n\n[TALİMAT]: Bu ürünleri kullanıcıya bir satış danışmanı gibi samimi ve yardımsever bir dille sun. ÖNEMLİ:
- ASLA "10 ürün buldum" gibi robot mesajlar verme!
- Her ürünü detaylıca anlat: adı, markası, fiyatı, varsa indirimi, stok durumu
- Eğer listede aynı ürünün farklı renkleri varsa (örn: Basic Shorts Black, Basic Shorts Blue...), bunları tek tek saymak yerine "Basic şortlarımızın farklı renk seçenekleri mevcut" gibi gruplayarak anlat
- Kullanıcının ihtiyacına odaklan ve neden bu ürünleri önerdiğini açıkla
- Samimi, doğal ve yardımsever bir dil kullan
- Ürün özelliklerini ve avantajlarını vurgula`;
      }

      const toolResult = {
        toolName: 'search_products',
        result: {
          message: summary,
          products: mappedProducts,
          count: mappedProducts.length,
          query,
          hasDiscounts: discountedProducts.length > 0,
          hasLowStock: lowStockProducts.length > 0,
          isFallback,
        },
        uiType: 'product_cards' as const, // Otomatik kart gösterimi
        data: mappedProducts,
      };

      console.log(`✅ [TOOL] executeSearchProducts tamamlandı:`, {
        productCount: toolResult.result.count,
        hasData: !!toolResult.data,
        dataLength: toolResult.data?.length,
        isFallback,
      });

      return toolResult;
    }

    console.warn(`⚠️  [TOOL] Arama sonucu ve fallback bulunamadı`);
    return {
      toolName: 'search_products',
      result: {
        products: [],
        count: 0,
        query,
        message: 'Üzgünüm, ne aradığınız kriterlere uygun ne de gösterilebilecek başka ürün bulamadım.',
      },
      uiType: 'text',
    };
  } catch (error) {
    console.error('❌ [TOOL] Error searching products:', error);
    return {
      toolName: 'search_products',
      result: {
        error: 'Ürün arama sırasında bir hata oluştu',
        query,
      },
      uiType: 'text',
    };
  }
}

export async function executeGetCampaigns(authToken: AuthToken): Promise<ToolCallResult> {
  try {
    console.log('🎉 [TOOL] İkas Admin Panel kampanyaları çekiliyor...');
    
    const ikasClient = getIkas(authToken);
    
    // Merchant bilgisini al (merchantId için - görsel URL formatında kullanılacak)
    let merchantId: string | undefined;
    try {
      const merchantResponse = await ikasClient.queries.getMerchant();
      if (merchantResponse.isSuccess && merchantResponse.data?.getMerchant?.id) {
        merchantId = merchantResponse.data.getMerchant.id;
        console.log(`🏪 [TOOL] Merchant ID alındı:`, merchantId);
      }
    } catch (error) {
      console.warn('⚠️ [TOOL] Merchant bilgisi alınamadı:', error);
    }
    
    // GraphQL'den kampanyaları çek - Sadece aktif olanları getir
    try {
      // listCampaign generated metodunda yok, direkt client.query kullan
      const campaignResponse = await ikasClient.queries.client.query({
        query: print(LIST_CAMPAIGN),
        variables: {
          pagination: {
            limit: 50,
            page: 1,
          },
          // dateRangeIsActive filtresini kaldırdık, tüm kampanyaları getirip sonra filtreleyeceğiz
          includeDeleted: false,
        },
      });
      
      console.log('📊 [TOOL] Campaign response:', {
        isSuccess: campaignResponse.isSuccess,
        hasData: !!campaignResponse.data?.listCampaign?.data,
        dataLength: campaignResponse.data?.listCampaign?.data?.length,
        error: campaignResponse.error,
      });
      
      if (campaignResponse.isSuccess && campaignResponse.data?.listCampaign?.data) {
        // Silinmemiş ve aktif tarih aralığında olan kampanyaları filtrele
        const now = Date.now();
        const campaigns = campaignResponse.data.listCampaign.data.filter((c: any) => {
          if (c.deleted) return false;
          
          // Tarih kontrolü
          if (c.dateRange) {
            const startDate = c.dateRange.startDate;
            const endDate = c.dateRange.endDate;
            
            if (startDate && now < startDate) return false; // Henüz başlamamış
            if (endDate && now > endDate) return false; // Bitiş tarihi geçmiş
          }
          
          return true;
        });
        
        console.log(`✅ [TOOL] ${campaigns.length} aktif kampanya bulundu.`);
        
        if (campaigns.length > 0) {
          // Her kampanya için ürünleri getir ve kampanya kartları oluştur
          const campaignCards: any[] = [];
          const campaignProducts: ProductCardData[] = [];
          
          for (const campaign of campaigns) {
            // Türkçe çeviriyi bul
            const trTranslation = campaign.translations?.find((t: any) => t.locale === 'tr') || campaign.translations?.[0];
            const campaignTitle = trTranslation?.title || campaign.title || 'Kampanya';
            const campaignDescription = trTranslation?.description || '';
            
            // İndirim bilgisini al
            let discountType = 'PERCENTAGE';
            let discountValue = 0;
            
            if (campaign.fixedDiscount) {
              discountType = campaign.fixedDiscount.discountType || 'PERCENTAGE';
              discountValue = campaign.fixedDiscount.discountValue || 0;
            } else if (campaign.tieredDiscount?.rules && campaign.tieredDiscount.rules.length > 0) {
              // Tiered discount varsa ilk kuralı kullan
              discountType = 'PERCENTAGE';
              discountValue = campaign.tieredDiscount.rules[0].amount || 0;
            }
            
            // Tarih bilgilerini al
            const startDate = campaign.dateRange?.startDate;
            const endDate = campaign.dateRange?.endDate;
            
            // Kampanya tipini kontrol et
            const campaignType = campaign.type;
            
            // Kampanya kartı oluştur
            const campaignCard = {
              id: campaign.id,
              title: campaignTitle,
              description: campaignDescription,
              discountType: discountType,
              discountValue: discountValue,
              startDate: startDate,
              endDate: endDate,
              isFreeShipping: campaign.isFreeShipping || false,
              hasCoupon: campaign.hasCoupon || false,
              type: campaignType,
            };
            
            campaignCards.push(campaignCard);
            
            // Kampanya tipine göre ürün çekme stratejisi
            // FIXED_AMOUNT ve FREE_SHIPPING gibi genel kampanyalarda ürün listesi gösterme
            const shouldFetchProducts = campaignType === 'RATIO' || campaignType === 'BUY_X_THEN_GET_Y';
            
            // Kampanya filtrelerini kullanarak ürünleri çek (sadece ürüne özgü kampanyalarda)
            if (shouldFetchProducts && campaign.filter) {
              const filterType = campaign.filter.type;
              const idList = campaign.filter.idList || [];
              
              console.log(`🔍 [TOOL] Kampanya "${campaignTitle}" için filtre:`, { filterType, idList });
              
              try {
                // Filter tipine göre ürünleri çek
                if (filterType === 'PRODUCT' && idList.length > 0) {
                  // Direkt ürün ID'leri ile ürünleri çek
                  const productResponse = await ikasClient.queries.listProduct({
                    id: { in: idList },
                    pagination: { limit: 20, page: 1 },
                  });
                  
                  if (productResponse.isSuccess && productResponse.data?.listProduct?.data) {
                    const products = productResponse.data.listProduct.data;
                    
                    for (const p of products) {
                      const firstVariant = p.variants?.find((v: any) => v.isActive) || p.variants?.[0];
                      if (!firstVariant) continue;
                      
                      const mainImage = firstVariant.images?.find((img: any) => img.isMain) || firstVariant.images?.[0];
                      const mainPrice = firstVariant.prices?.find((price: any) => price.sellPrice) || firstVariant.prices?.[0];
                      
                      const imageUrl = getIkasImageUrl(mainImage?.imageId, mainImage?.fileName, merchantId);
                      const sellPrice = mainPrice?.sellPrice || 0;
                      const discountPrice = mainPrice?.discountPrice;
                      const finalPrice = discountPrice && discountPrice < sellPrice ? discountPrice : sellPrice;
                      
                      campaignProducts.push({
                        id: p.id,
                        name: p.name || 'İsimsiz Ürün',
                        imageUrl,
                        price: finalPrice,
                        originalPrice: sellPrice,
                        discountPrice: discountPrice,
                        currencyCode: mainPrice?.currencyCode || 'TL',
                        currencySymbol: mainPrice?.currencySymbol || '₺',
                        variantId: firstVariant.id,
                        sku: firstVariant.sku,
                        slug: p.metaData?.slug,
                        brandName: p.brand?.name,
                      });
                    }
                  }
                } else if (filterType === 'CATEGORY' && idList.length > 0) {
                  // Kategori ID'leri ile ürünleri çek
                  const productResponse = await ikasClient.queries.listProduct({
                    categoryId: { in: idList },
                    pagination: { limit: 20, page: 1 },
                  });
                  
                  if (productResponse.isSuccess && productResponse.data?.listProduct?.data) {
                    const products = productResponse.data.listProduct.data;
                    
                    for (const p of products) {
                      const firstVariant = p.variants?.find((v: any) => v.isActive) || p.variants?.[0];
                      if (!firstVariant) continue;
                      
                      const mainImage = firstVariant.images?.find((img: any) => img.isMain) || firstVariant.images?.[0];
                      const mainPrice = firstVariant.prices?.find((price: any) => price.sellPrice) || firstVariant.prices?.[0];
                      
                      const imageUrl = getIkasImageUrl(mainImage?.imageId, mainImage?.fileName, merchantId);
                      const sellPrice = mainPrice?.sellPrice || 0;
                      const discountPrice = mainPrice?.discountPrice;
                      const finalPrice = discountPrice && discountPrice < sellPrice ? discountPrice : sellPrice;
                      
                      campaignProducts.push({
                        id: p.id,
                        name: p.name || 'İsimsiz Ürün',
                        imageUrl,
                        price: finalPrice,
                        originalPrice: sellPrice,
                        discountPrice: discountPrice,
                        currencyCode: mainPrice?.currencyCode || 'TL',
                        currencySymbol: mainPrice?.currencySymbol || '₺',
                        variantId: firstVariant.id,
                        sku: firstVariant.sku,
                        slug: p.metaData?.slug,
                        brandName: p.brand?.name,
                      });
                    }
                  }
                } else if (filterType === 'PRODUCT_BRAND' && idList.length > 0) {
                  // Marka ID'leri ile ürünleri çek
                  const productResponse = await ikasClient.queries.listProduct({
                    brandId: { in: idList },
                    pagination: { limit: 20, page: 1 },
                  });
                  
                  if (productResponse.isSuccess && productResponse.data?.listProduct?.data) {
                    const products = productResponse.data.listProduct.data;
                    
                    for (const p of products) {
                      const firstVariant = p.variants?.find((v: any) => v.isActive) || p.variants?.[0];
                      if (!firstVariant) continue;
                      
                      const mainImage = firstVariant.images?.find((img: any) => img.isMain) || firstVariant.images?.[0];
                      const mainPrice = firstVariant.prices?.find((price: any) => price.sellPrice) || firstVariant.prices?.[0];
                      
                      const imageUrl = getIkasImageUrl(mainImage?.imageId, mainImage?.fileName, merchantId);
                      const sellPrice = mainPrice?.sellPrice || 0;
                      const discountPrice = mainPrice?.discountPrice;
                      const finalPrice = discountPrice && discountPrice < sellPrice ? discountPrice : sellPrice;
                      
                      campaignProducts.push({
                        id: p.id,
                        name: p.name || 'İsimsiz Ürün',
                        imageUrl,
                        price: finalPrice,
                        originalPrice: sellPrice,
                        discountPrice: discountPrice,
                        currencyCode: mainPrice?.currencyCode || 'TL',
                        currencySymbol: mainPrice?.currencySymbol || '₺',
                        variantId: firstVariant.id,
                        sku: firstVariant.sku,
                        slug: p.metaData?.slug,
                        brandName: p.brand?.name,
                      });
                    }
                  }
                }
              } catch (error) {
                console.error(`❌ [TOOL] Kampanya "${campaignTitle}" ürünleri çekilirken hata:`, error);
              }
            }
          }
          
          // Mesaj oluştur - Kısa ve öz olmalı
          let message = '';
          
          if (campaigns.length === 1) {
            // Tek kampanya varsa direkt açıkla
            const campaign = campaignCards[0];
            message = `🎉 **${campaign.title}**\n\n`;
            
            if (campaign.description) {
              message += `${campaign.description}\n\n`;
            }
            
            // Kampanya detayları
            const details: string[] = [];
            
            if (campaign.discountValue > 0) {
              const discountText = campaign.discountType === 'PERCENTAGE' 
                ? `%${campaign.discountValue} indirim`
                : `${campaign.discountValue} TL indirim`;
              details.push(`💰 ${discountText}`);
            }
            
            if (campaign.endDate) {
              const endDate = new Date(campaign.endDate).toLocaleDateString('tr-TR');
              details.push(`📅 ${endDate} tarihine kadar geçerli`);
            }
            
            if (campaign.isFreeShipping) {
              details.push(`🚚 Ücretsiz kargo`);
            }
            
            if (campaign.hasCoupon) {
              details.push(`🎟️ Kupon kodu gerekli`);
            }
            
            if (details.length > 0) {
              message += details.join(' • ') + '\n';
            }
            
            // Ürün listesi varsa genel açıklama
            if (campaignProducts.length > 0) {
              message += `\n✨ Kampanya kapsamındaki ürünleri aşağıda görebilirsiniz. Hangi ürün ilginizi çekiyor?`;
            }
          } else {
            // Birden fazla kampanya varsa liste halinde
            message = `🔥 Mağazamızda şu an ${campaigns.length} harika kampanya var!\n\n`;
            
            campaignCards.forEach((campaign, index) => {
              message += `**${index + 1}. ${campaign.title}**`;
              
              if (campaign.discountValue > 0) {
                const discountText = campaign.discountType === 'PERCENTAGE' 
                  ? `%${campaign.discountValue}`
                  : `${campaign.discountValue} TL`;
                message += ` - ${discountText} indirim`;
              }
              
              if (campaign.isFreeShipping) {
                message += ` + Ücretsiz Kargo`;
              }
              
              message += `\n`;
              
              if (campaign.description) {
                message += `   ${campaign.description}\n`;
              }
              
              if (campaign.endDate) {
                const endDate = new Date(campaign.endDate).toLocaleDateString('tr-TR');
                message += `   📅 ${endDate} tarihine kadar\n`;
              }
              
              message += `\n`;
            });
            
            if (campaignProducts.length > 0) {
              message += `Kampanyalı ürünleri aşağıda listeledim. Hangi kategoriye göz atmak istersiniz?`;
            } else {
              message += `Hangi kampanya hakkında daha fazla bilgi almak istersiniz?`;
            }
          }
          
          // Eğer kampanyalı ürünler varsa onları göster
          if (campaignProducts.length > 0) {
            // Benzersiz ürünleri al
            const uniqueProducts = Array.from(
              new Map(campaignProducts.map(p => [p.id, p])).values()
            ).slice(0, 10);
            
            return {
              toolName: 'get_campaigns',
              result: {
                message,
                campaigns: campaignCards,
                campaignProducts: uniqueProducts,
                count: campaigns.length,
              },
              uiType: 'product_cards' as const,
              data: uniqueProducts,
            };
          } else {
            return {
              toolName: 'get_campaigns',
              result: {
                message,
                campaigns: campaignCards,
                count: campaigns.length,
              },
              uiType: 'campaign_cards' as const,
              data: campaignCards,
            };
          }
        }
      }
    } catch (gqlError: any) {
      console.warn('⚠️ [TOOL] GraphQL kampanya sorgusu başarısız, fallback olarak indirimli ürünler getiriliyor:', gqlError);
      
      // Fallback: İndirimli ürünleri göster
      const searchResult = await executeSearchProducts(authToken, undefined, 50);
      
      if (searchResult.uiType === 'product_cards' && searchResult.data) {
        const allProducts = searchResult.data as ProductCardData[];
        const discountedProducts = allProducts.filter(p => 
          p.discountPrice && p.originalPrice && p.originalPrice > p.price
        );
        
        if (discountedProducts.length > 0) {
          discountedProducts.sort((a, b) => {
            const discountPercentA = a.originalPrice && a.price 
              ? ((a.originalPrice - a.price) / a.originalPrice)
              : 0;
            const discountPercentB = b.originalPrice && b.price 
              ? ((b.originalPrice - b.price) / b.originalPrice)
              : 0;
            return discountPercentB - discountPercentA;
          });
          
          const topCampaigns = discountedProducts.slice(0, 10);
          
          let message = `Harika haber! Mağazamızda şu an ${discountedProducts.length} üründe indirim fırsatı var. 🔥\n\n`;
          message += `Sizin için en iyi fırsatları listeledim:\n\n`;
          
          topCampaigns.forEach((p, index) => {
            const discountPercent = p.originalPrice && p.originalPrice > p.price 
              ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100) 
              : 0;
            message += `${index + 1}. **${p.name}**: %${discountPercent} indirimle ${p.currencySymbol}${p.price} (Eski Fiyat: ${p.currencySymbol}${p.originalPrice})\n`;
          });
          
          message += `\nBu ürünleri kaçırmamanızı tavsiye ederim!`;
          
          return {
            toolName: 'get_campaigns',
            result: {
              message,
              campaigns: topCampaigns,
              count: topCampaigns.length,
            },
            uiType: 'product_cards' as const,
            data: topCampaigns,
          };
        }
      }
    }

    return {
      toolName: 'get_campaigns',
      result: {
        message: 'Şu anda aktif bir kampanya bulunmuyor. Ancak yeni sezon ürünlerimize göz atmak isteyebilirsiniz!',
        campaigns: [],
        count: 0,
      },
      uiType: 'text',
    };
  } catch (error) {
    console.error('Error getting campaigns:', error);
    return {
      toolName: 'get_campaigns',
      result: { error: 'Kampanyalar yüklenirken bir hata oluştu' },
      uiType: 'text',
    };
  }
}

// executeSearchProducts içinde kullanılabilmesi için import edilmesi gereken ProductCardData tipi
// Ancak circular dependency olmaması için burada tekrar tanımlamak yerine any kullanabiliriz veya cast edebiliriz.
// Yukarıdaki kodda 'as ProductCardData[]' kullandık, bu interface'i ProductCard bileşeninden import etmemiz lazım
// veya tools.ts içinde tanımlamalıyız.
// ProductCardData zaten ProductCard.tsx içinde export ediliyor ama orası client component.
// tools.ts server-side veya shared logic. 
// Bu yüzden ProductCardData benzeri bir tipi burada tanımlamak daha güvenli olabilir.
interface ProductCardData {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  discountPrice?: number;
  currencySymbol?: string;
  [key: string]: any;
}

export async function executeGetCustomerContext(
  authToken: AuthToken,
  customerId?: string
): Promise<ToolCallResult> {
  try {
    const ikasClient = getIkas(authToken);
    
    let response;
    try {
      response = await ikasClient.queries.listCustomer({
        id: customerId ? { eq: customerId } : undefined,
        pagination: {
          limit: 1,
          page: 1,
        },
      });
    } catch (gqlError: any) {
      console.error('GraphQL query error:', gqlError);
      return {
        toolName: 'get_customer_context',
        result: {
          error: 'Müşteri sorgusu şu anda kullanılamıyor',
          note: 'GraphQL şeması güncellenmeli veya sorgu düzeltilmeli',
        },
        uiType: 'text',
      };
    }

    if (response.isSuccess && response.data?.listCustomer?.data?.[0]) {
      const customer = response.data.listCustomer.data[0];
      return {
        toolName: 'get_customer_context',
        result: {
          customer: {
            id: customer.id,
            fullName: customer.fullName,
            email: customer.email,
            phone: customer.phone,
            firstName: customer.firstName,
            lastName: customer.lastName,
          },
        },
        uiType: 'text',
      };
    }

    return {
      toolName: 'get_customer_context',
      result: { customer: null, message: 'Müşteri bilgisi bulunamadı' },
      uiType: 'text',
    };
  } catch (error) {
    console.error('Error getting customer context:', error);
    return {
      toolName: 'get_customer_context',
      result: { error: 'Müşteri bilgileri alınırken bir hata oluştu' },
      uiType: 'text',
    };
  }
}

export async function executeManageCart(action: 'view'): Promise<ToolCallResult> {
  try {
    return {
      toolName: 'manage_cart',
      result: {
        message: 'Sepet bilgileri tarayıcıda saklanıyor. Sepetinizi görmek için lütfen ürün kartlarındaki "Sepete Ekle" butonunu kullanarak ürün ekleyin.',
        note: 'Sepet işlemleri client-side yönetiliyor',
      },
      uiType: 'text',
    };
  } catch (error) {
    console.error('Error managing cart:', error);
    return {
      toolName: 'manage_cart',
      result: { error: 'Sepet işlemi sırasında bir hata oluştu' },
      uiType: 'text',
    };
  }
}

import React from 'react';

/**
 * İkas görsel URL'lerini oluşturur
 * GraphQL'den gelen imageId ile CDN URL'i oluşturur
 * 
 * İkas CDN formatı: https://cdn.myikas.com/images/{merchantId}/{imageId}/image_{size}.webp
 * 
 * Örnek: https://cdn.myikas.com/images/86e7bead-3b70-4d94-92ec-b5f62f109435/e293d193-3ad7-420c-93ec-49cbf7a554bd/image_1080.webp
 * 
 * Desteklenen boyutlar: image_180.webp, image_360.webp, image_540.webp, image_1080.webp
 */
export function getIkasImageUrl(imageId?: string, fileName?: string, merchantId?: string): string | undefined {
  if (!imageId) {
    return undefined;
  }

  try {
    // Eğer imageId zaten tam URL ise, direkt döndür
    if (imageId.startsWith('http://') || imageId.startsWith('https://')) {
      return imageId;
    }

    // İkas CDN base URL
    const baseUrl = 'https://cdn.myikas.com';
    
    // Debug: Gelen değerleri logla
    console.log(`🖼️ [IMAGE] getIkasImageUrl çağrıldı:`, {
      imageId,
      fileName,
      merchantId,
    });
    
    // Merchant ID ile doğru formatı kullan
    if (merchantId) {
      // fileName varsa, tam path kullan
      if (fileName && fileName !== 'null' && fileName.trim().length > 0 && !fileName.includes('undefined')) {
        const url = `${baseUrl}/images/${merchantId}/${imageId}/${fileName}`;
        console.log(`🔗 [IMAGE] URL oluşturuldu (merchantId + fileName): ${url}`);
        return url;
      }
      
      // fileName yoksa, varsayılan olarak image_360.webp kullan (küçük boyut, hızlı yükleme)
      // İhtiyaca göre image_540.webp veya image_1080.webp de kullanılabilir
      const url = `${baseUrl}/images/${merchantId}/${imageId}/image_360.webp`;
      console.log(`🔗 [IMAGE] URL oluşturuldu (merchantId, varsayılan image_360.webp): ${url}`);
      return url;
    }
    
    // Merchant ID yoksa, uyarı ver ve undefined döndür
    console.warn(`⚠️ [IMAGE] Merchant ID eksik, görsel URL'i oluşturulamadı (imageId: ${imageId})`);
    return undefined;
  } catch (error) {
    console.error(`❌ [IMAGE] getIkasImageUrl hatası:`, error);
    return undefined;
  }
}

/**
 * Görsel yükleme hatası durumunda placeholder gösterir
 * Next.js Image component için optimize edilmiş
 */
export function handleImageError(event: React.SyntheticEvent<HTMLImageElement, Event>) {
  const target = event.target as HTMLImageElement;
  target.style.display = 'none';
  
  // Parent container'a placeholder ekle
  const parent = target.parentElement;
  if (parent && !parent.querySelector('.image-placeholder')) {
    const placeholder = document.createElement('div');
    placeholder.className = 'image-placeholder absolute inset-0 flex items-center justify-center text-gray-400 text-xs bg-gray-100';
    placeholder.textContent = 'Görsel yüklenemedi';
    parent.appendChild(placeholder);
  }
}

/**
 * Image URL'ini validate eder
 */
export function isValidImageUrl(url?: string): boolean {
  if (!url) return false;
  try {
    // URL formatını kontrol et
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return true;
    }
    // Relative URL'ler de geçerli olabilir
    if (url.startsWith('/')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}


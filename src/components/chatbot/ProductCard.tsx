'use client';

import React, { useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { handleImageError } from '@/lib/chatbot/image-helpers';
import Image from 'next/image';
import { ImageIcon } from 'lucide-react';

export interface ProductVariant {
  id: string;
  sku?: string;
  price?: number;
  originalPrice?: number;
  discountPrice?: number;
  stockQuantity?: number;
  attributes?: Array<{
    value: string;
    productAttributeId?: string;
    productAttributeOptionId?: string;
  }>;
}

export interface ProductCardData {
  id: string;
  name: string;
  description?: string;
  shortDescription?: string;
  imageUrl?: string;
  price?: number;
  originalPrice?: number;
  discountPrice?: number;
  currencyCode?: string;
  currencySymbol?: string;
  variantId?: string;
  sku?: string;
  stockQuantity?: number;
  categories?: Array<{ id: string; name: string }>;
  tags?: Array<{ id: string; name: string }>;
  slug?: string;
  brandName?: string;
  variants?: ProductVariant[];
}

interface ProductCardProps {
  product: ProductCardData;
  onAddToCart?: (variantId: string, quantity?: number) => void;
  onViewDetails?: (productId: string, slug?: string) => void;
  className?: string;
}

export function ProductCard({ product, onAddToCart, onViewDetails, className }: ProductCardProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(product.variantId || null);

  const handleViewDetails = () => {
    if (onViewDetails) {
      onViewDetails(product.id, product.slug);
    }
  };

  // Variant'ları beden (size) attribute'una göre grupla
  const sizeVariants = useMemo(() => {
    if (!product.variants || product.variants.length === 0) {
      return [];
    }

    // Eğer sadece bir variant varsa, beden seçimi gösterme
    if (product.variants.length === 1) {
      return [];
    }

    // Tüm variant'ları al ve beden bilgilerini çıkar
    const variantsWithSize = product.variants.map((variant) => {
      // Önce beden attribute'unu ara
      let sizeAttr = variant.attributes?.find((attr) => 
        attr.value && (
          attr.value.toLowerCase().includes('beden') ||
          attr.value.toLowerCase().includes('size')
        )
      );
      
      // Eğer bulunamazsa, standart beden değerlerini kontrol et
      if (!sizeAttr) {
        sizeAttr = variant.attributes?.find((attr) => 
          attr.value && ['xs', 's', 'm', 'l', 'xl', 'xxl', 'xxxl', '36', '38', '40', '42', '44', '46', '48', '50'].includes(attr.value.toLowerCase())
        );
      }
      
      // Eğer hala bulunamazsa, tüm attributes'ları birleştir
      if (!sizeAttr && variant.attributes && variant.attributes.length > 0) {
        const allValues = variant.attributes.map(a => a.value).filter(Boolean).join(' / ');
        return {
          variant,
          size: allValues || `Varyant ${variant.sku || variant.id.slice(0, 8)}`,
        };
      }
      
      return {
        variant,
        size: sizeAttr?.value || `Varyant ${variant.sku || variant.id.slice(0, 8)}`,
      };
    });

    // Bedenlere göre grupla
    const groupedBySize = new Map<string, ProductVariant[]>();
    variantsWithSize.forEach(({ variant, size }) => {
      if (!groupedBySize.has(size)) {
        groupedBySize.set(size, []);
      }
      groupedBySize.get(size)!.push(variant);
    });

    return Array.from(groupedBySize.entries()).map(([size, variants]) => ({
      size,
      variants,
      // İlk variant'ı varsayılan olarak kullan
      defaultVariant: variants[0],
    }));
  }, [product.variants]);

  // Seçili variant'ı bul
  const selectedVariant = useMemo(() => {
    if (!selectedVariantId && product.variants && product.variants.length > 0) {
      return product.variants[0];
    }
    return product.variants?.find((v) => v.id === selectedVariantId) || product.variants?.[0];
  }, [selectedVariantId, product.variants]);

  // Eğer sadece bir variant varsa veya variant yoksa, mevcut fiyatı kullan
  const displayPrice = selectedVariant?.price ?? product.price ?? 0;
  const displayOriginalPrice = selectedVariant?.originalPrice ?? product.originalPrice;
  const displayDiscountPrice = selectedVariant?.discountPrice ?? product.discountPrice;
  const finalPrice = displayDiscountPrice && displayOriginalPrice && displayDiscountPrice < displayOriginalPrice 
    ? displayDiscountPrice 
    : displayPrice;
  const hasDiscount = displayOriginalPrice && displayOriginalPrice > finalPrice;
  const discountPercent = hasDiscount && displayOriginalPrice 
    ? Math.round(((displayOriginalPrice - finalPrice) / displayOriginalPrice) * 100) 
    : 0;

  const currency = product.currencySymbol || product.currencyCode || '₺';

  const handleSizeChange = (variantId: string) => {
    setSelectedVariantId(variantId);
  };

  const handleAddToCartClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Ürün detayına gitmeyi engelle
    
    // Eğer dışarıdan bir onAddToCart prop'u verildiyse onu kullan
    if (onAddToCart) {
      if (selectedVariant) {
        onAddToCart(selectedVariant.id, 1);
      } else if (product.variantId) {
        onAddToCart(product.variantId, 1);
      } else if (product.variants && product.variants.length > 0) {
        // Eğer seçili variant yoksa ama listede variant varsa ilkini ekle
        onAddToCart(product.variants[0].id, 1);
      }
    }
  };

  return (
    <div 
      onClick={handleViewDetails}
      className={`flex flex-col bg-white rounded-xl overflow-hidden cursor-pointer border border-transparent hover:border-primary/20 transition-all active:scale-[0.98] ${className || ''}`}
    >
      <div className="relative aspect-square w-full bg-gray-50 overflow-hidden rounded-xl">
        {product.imageUrl && product.imageUrl.trim() ? (
          <Image
            src={product.imageUrl}
            alt={product.name || 'Ürün görseli'}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 33vw"
            unoptimized={product.imageUrl.startsWith('http')}
            onError={(e) => {
              // Next.js Image onError handler - Sessizce placeholder göster
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
              const parent = target.parentElement;
              if (parent && !parent.querySelector('.image-placeholder')) {
                const placeholder = document.createElement('div');
                placeholder.className = 'image-placeholder absolute inset-0 flex flex-col items-center justify-center text-gray-400 bg-gray-50';
                placeholder.innerHTML = `
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="mb-2 opacity-50"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                  <span class="text-[10px] font-medium opacity-60">Görsel Yok</span>
                `;
                parent.appendChild(placeholder);
              }
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-50">
            <ImageIcon className="w-8 h-8 mb-2 opacity-50" />
            <span className="text-[10px] font-medium opacity-60">Görsel Yok</span>
          </div>
        )}
        {hasDiscount && discountPercent > 0 && (
          <div className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm z-10">
            %{discountPercent}
          </div>
        )}
      </div>
      
      <div className="flex flex-col pt-3 pb-2 px-1" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-sm font-medium text-gray-900 line-clamp-1 mb-0.5">{product.name || 'İsimsiz Ürün'}</h3>
        
        <div className="flex items-center gap-1.5 mb-1">
          <span className="text-sm font-bold text-gray-900">
            {currency}{finalPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          {hasDiscount && displayOriginalPrice && (
            <span className="text-[11px] text-gray-400 line-through">
              {currency}{displayOriginalPrice.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          )}
        </div>

        {product.brandName && (
          <span className="text-[11px] text-gray-500 font-medium mb-1">
            {product.brandName}
          </span>
        )}

        {/* Beden Seçimi Kaldırıldı - Chatbot üzerinden yönetilecek */}
        {/* Sepete Ekle Butonu */}
        {onAddToCart && (
          <button
            type="button"
            onClick={handleAddToCartClick}
            disabled={!selectedVariant && !product.variantId}
            className="mt-1 w-full py-1.5 px-3 bg-primary text-primary-foreground text-xs font-medium rounded hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Sepete Ekle
          </button>
        )}
      </div>
    </div>
  );
}


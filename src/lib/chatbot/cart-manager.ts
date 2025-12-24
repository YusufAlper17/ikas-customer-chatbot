'use client';

export interface CartItem {
  variantId: string;
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  currencyCode: string;
  imageUrl?: string;
  sku?: string;
}

class CartManager {
  private static STORAGE_KEY = 'ikas_chatbot_cart';
  private items: CartItem[] = [];

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadFromStorage();
    }
  }

  private loadFromStorage() {
    try {
      const stored = localStorage.getItem(CartManager.STORAGE_KEY);
      if (stored) {
        this.items = JSON.parse(stored);
      }
    } catch (error) {
      console.error('Cart yüklenirken hata:', error);
      this.items = [];
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(CartManager.STORAGE_KEY, JSON.stringify(this.items));
    } catch (error) {
      console.error('Cart kaydedilirken hata:', error);
    }
  }

  addItem(item: Omit<CartItem, 'quantity'> & { quantity?: number }): CartItem {
    const existingItem = this.items.find((i) => i.variantId === item.variantId);

    if (existingItem) {
      existingItem.quantity += item.quantity || 1;
    } else {
      this.items.push({
        ...item,
        quantity: item.quantity || 1,
      });
    }

    this.saveToStorage();
    return existingItem || this.items[this.items.length - 1];
  }

  removeItem(variantId: string): boolean {
    const index = this.items.findIndex((i) => i.variantId === variantId);
    if (index !== -1) {
      this.items.splice(index, 1);
      this.saveToStorage();
      return true;
    }
    return false;
  }

  updateQuantity(variantId: string, quantity: number): boolean {
    const item = this.items.find((i) => i.variantId === variantId);
    if (item) {
      if (quantity <= 0) {
        return this.removeItem(variantId);
      }
      item.quantity = quantity;
      this.saveToStorage();
      return true;
    }
    return false;
  }

  getItems(): CartItem[] {
    return [...this.items];
  }

  getTotal(): { total: number; currencyCode: string; itemCount: number } {
    if (this.items.length === 0) {
      return { total: 0, currencyCode: 'TL', itemCount: 0 };
    }

    const currencyCode = this.items[0].currencyCode;
    const total = this.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const itemCount = this.items.reduce((sum, item) => sum + item.quantity, 0);

    return { total, currencyCode, itemCount };
  }

  clear(): void {
    this.items = [];
    this.saveToStorage();
  }

  getItemCount(): number {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }
}

export const cartManager = typeof window !== 'undefined' ? new CartManager() : null;





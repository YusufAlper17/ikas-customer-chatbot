export type ClientActionType =
  | 'navigate'
  | 'openSearch'
  | 'openProduct'
  | 'openCart'
  | 'openCheckout'
  | 'addToCart';

export interface ClientAction {
  type: ClientActionType;
  payload: Record<string, string | number | undefined>;
}

export interface PageContext {
  url?: string;
  pathname?: string;
  pageType?: string;
  productId?: string;
  productName?: string;
  productSlug?: string;
  cartItemCount?: number;
  lastEvent?: string;
}

export function buildStorefrontUrl(storeName: string, path: string): string {
  const base = `https://${storeName}.ikas.shop`;
  return path.startsWith('http') ? path : `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export function createNavigateAction(url: string): ClientAction {
  return { type: 'navigate', payload: { url } };
}

export function createOpenSearchAction(storeName: string, query: string): ClientAction {
  return {
    type: 'openSearch',
    payload: { url: buildStorefrontUrl(storeName, `/search?q=${encodeURIComponent(query)}`), query },
  };
}

export function createOpenProductAction(storeName: string, slug: string): ClientAction {
  return {
    type: 'openProduct',
    payload: { url: buildStorefrontUrl(storeName, `/products/${slug}`), slug },
  };
}

export function createOpenCartAction(storeName: string): ClientAction {
  return { type: 'openCart', payload: { url: buildStorefrontUrl(storeName, '/cart') } };
}

export function createOpenCheckoutAction(storeName: string): ClientAction {
  return { type: 'openCheckout', payload: { url: buildStorefrontUrl(storeName, '/checkout') } };
}

export function createAddToCartAction(variantId: string, quantity: number, productSlug?: string): ClientAction {
  return {
    type: 'addToCart',
    payload: { variantId, quantity, slug: productSlug },
  };
}

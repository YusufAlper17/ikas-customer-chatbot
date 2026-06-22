(function () {
  var COBI_NS = 'cobi-widget';
  var params = new URLSearchParams(document.currentScript?.src?.split('?')[1] || '');
  var appUrl = params.get('appUrl') || '';
  var authorizedAppId = params.get('authorizedAppId') || '';
  var storeName = params.get('storeName') || '';

  if (!appUrl || !authorizedAppId || !storeName) {
    console.error('[Cobi] Missing widget configuration');
    return;
  }

  var isOpen = false;
  var iframe = null;
  var pageContext = {};

  function detectPageType(pathname) {
    if (!pathname || pathname === '/') return 'home';
    if (/\/products?\//.test(pathname)) return 'product';
    if (/\/(cart|sepet)\b/.test(pathname)) return 'cart';
    if (/\/(checkout|odeme|order)\b/.test(pathname)) return 'checkout';
    if (/\/(search|arama)\b/.test(pathname)) return 'search';
    if (/\/(collections?|categor|kategori)\b/.test(pathname)) return 'collection';
    return 'other';
  }

  function parseProductSlug(pathname) {
    var match = pathname.match(/\/products?\/([^/?#]+)/);
    return match ? decodeURIComponent(match[1]) : undefined;
  }

  function refreshPageContext() {
    var pathname = window.location.pathname;
    pageContext.url = window.location.href;
    pageContext.pathname = pathname;
    pageContext.pageType = detectPageType(pathname);
    var slug = parseProductSlug(pathname);
    if (slug) pageContext.productSlug = slug;
  }

  function sendPageContext() {
    if (!iframe || !iframe.contentWindow) return;
    iframe.contentWindow.postMessage({ source: COBI_NS, type: 'pageContext', payload: pageContext }, '*');
  }

  refreshPageContext();

  function handleClientAction(action) {
    if (!action || !action.type) return;
    var payload = action.payload || {};
    switch (action.type) {
      case 'navigate':
      case 'openSearch':
      case 'openProduct':
      case 'openCart':
      case 'openCheckout':
        if (payload.url) window.location.href = payload.url;
        break;
      case 'addToCart':
        if (payload.slug) {
          window.location.href = '/products/' + payload.slug;
        } else if (payload.url) {
          window.location.href = payload.url;
        } else {
          window.location.href = '/cart';
        }
        break;
      default:
        break;
    }
  }

  window.addEventListener('message', function (event) {
    var data = event.data;
    if (!data || data.source !== COBI_NS) return;
    if (data.type === 'ready') {
      refreshPageContext();
      sendPageContext();
    }
    if (data.type === 'clientAction') handleClientAction(data.payload);
    if (data.type === 'resize' && iframe) {
      iframe.style.height = data.payload?.height || 'min(640px, 100vh)';
    }
  });

  if (window.IkasEvents && typeof window.IkasEvents.subscribe === 'function') {
    window.IkasEvents.subscribe({
      id: 'cobi_events_' + Date.now(),
      callback: function (event) {
        if (!event) return;
        pageContext.lastEvent = event.type;
        var data = event.data || {};
        if (data.product) {
          pageContext.productId = data.product.id || pageContext.productId;
          pageContext.productName = data.product.name || pageContext.productName;
        }
        if (typeof data.cartItemCount === 'number') {
          pageContext.cartItemCount = data.cartItemCount;
        } else if (data.cart && Array.isArray(data.cart.items)) {
          pageContext.cartItemCount = data.cart.items.length;
        }
        refreshPageContext();
        sendPageContext();
      },
    });
  }

  window.addEventListener('popstate', function () {
    refreshPageContext();
    sendPageContext();
  });

  var style = document.createElement('style');
  style.textContent =
    '#cobi-launcher{position:fixed;bottom:24px;right:24px;z-index:2147483646;width:60px;height:60px;border-radius:9999px;border:none;cursor:pointer;background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;box-shadow:0 12px 30px rgba(79,70,229,.35);display:flex;align-items:center;justify-content:center;transition:transform .2s ease}#cobi-launcher:hover{transform:scale(1.05)}#cobi-panel{position:fixed;bottom:96px;right:24px;z-index:2147483645;width:min(400px,calc(100vw - 32px));height:min(640px,calc(100vh - 120px));border:none;border-radius:16px;overflow:hidden;box-shadow:0 20px 50px rgba(15,23,42,.25);display:none;background:transparent}';
  document.head.appendChild(style);

  var launcher = document.createElement('button');
  launcher.id = 'cobi-launcher';
  launcher.setAttribute('aria-label', 'Cobi destek');
  launcher.innerHTML =
    '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a4 4 0 0 1-4 4H7l-4 4V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/></svg>';

  iframe = document.createElement('iframe');
  iframe.id = 'cobi-panel';
  iframe.title = 'Cobi Müşteri Desteği';
  iframe.allow = 'clipboard-write';
  iframe.src =
    appUrl.replace(/\/$/, '') +
    '/widget?' +
    new URLSearchParams({ authorizedAppId: authorizedAppId, storeName: storeName }).toString();

  launcher.addEventListener('click', function () {
    isOpen = !isOpen;
    iframe.style.display = isOpen ? 'block' : 'none';
    if (isOpen) {
      refreshPageContext();
      sendPageContext();
    }
  });

  document.body.appendChild(launcher);
  document.body.appendChild(iframe);
})();

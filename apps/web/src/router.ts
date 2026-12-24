// Hash-based routing: #/ , #/catalog[?q=] , #/catalog/new , #/category/<slug> , #/product/<slug> , #/cart , #/checkout , #/order/<id> , #/admin[/<section>]
import { useEffect, useState } from 'react';

export interface Route {
  view: 'home' | 'category' | 'catalog' | 'product' | 'cart' | 'checkout' | 'order' | 'admin' | 'about' | 'contact' | 'terms' | 'privacy' | 'shipping' | 'collections' | 'lookbook' | 'brands';
  slug?: string;
  id?: string;
  query?: string;
  filter?: 'new';
  look?: string;
  adminSection?: 'dashboard' | 'products' | 'orders' | 'categories' | 'collections' | 'looks' | 'brands' | 'promos';
}

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\//, '');
  const [pathPart = '', queryPart] = clean.split('?');
  const parts = pathPart.split('/').filter(Boolean);
  if (parts.length === 0) return { view: 'home' };
  const [head, second] = parts as [string, string | undefined];
  // Only a real ?q= term goes to the search box; other params (e.g. ?look=<slug>) are dropped here.
  const query = queryPart?.startsWith('q=') ? decodeURIComponent(queryPart.slice(2)) : undefined;
  switch (head) {
    case 'catalog': {
      const lookParam = queryPart?.match(/(?:^|[&?])look=([^&]*)/)?.[1];
      return { view: 'catalog', query, filter: second === 'new' ? 'new' : undefined, look: lookParam ? decodeURIComponent(lookParam) : undefined };
    }
    case 'category':
      return second ? { view: 'category', slug: decodeURIComponent(second), query } : { view: 'home' };
    case 'product':
      return second ? { view: 'product', slug: decodeURIComponent(second) } : { view: 'home' };
    case 'cart':
      return { view: 'cart' };
    case 'checkout':
      return { view: 'checkout' };
    case 'order':
      return second ? { view: 'order', id: second } : { view: 'home' };
    case 'admin': {
      const section = second as Route['adminSection'] | undefined;
      const valid: Array<Route['adminSection']> = ['dashboard', 'products', 'orders', 'categories', 'collections', 'looks', 'brands', 'promos'];
      return { view: 'admin', adminSection: section && valid.includes(section) ? section : 'dashboard' };
    }
    case 'about':
      return { view: 'about' };
    case 'contact':
      return { view: 'contact' };
    case 'terms':
      return { view: 'terms' };
    case 'privacy':
      return { view: 'privacy' };
    case 'shipping':
      return { view: 'shipping' };
    case 'collections':
      return { view: 'collections' };
    case 'lookbook':
      return { view: 'lookbook' };
    case 'brands':
      return { view: 'brands' };
    default:
      return { view: 'home' };
  }
}

export function navigate(path: string): void {
  window.location.hash = path.startsWith('#') ? path : `#/${path.replace(/^\//, '')}`;
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}

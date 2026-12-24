import { useEffect, useState } from 'react';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { useCart } from '../context/cart';
import { navigate } from '../router';

const NAV_LINKS = [
  { href: '#/catalog', key: 'nav.shop' },
  { href: '#/collections', key: 'nav.collections' },
  { href: '#/lookbook', key: 'nav.lookbook' },
  { href: '#/brands', key: 'nav.brands' },
  { href: '#/about', key: 'nav.about' },
];

export function Header() {
  const { t, lang, setLang } = useI18n();
  const { cart, openDrawer } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [menuOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = searchTerm.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    navigate(term ? `catalog?q=${encodeURIComponent(term)}` : 'catalog');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <button
          type="button"
          className="rounded p-2 hover:bg-stone-100 lg:hidden"
          aria-label={t('nav.menu')}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
        </button>

        <a href="#/" className="text-xl font-bold tracking-tight" aria-label="Concept Store home">
          CONCEPT<span className="text-accent">.</span>
        </a>

        <nav className="ml-6 hidden items-center gap-6 lg:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <a key={link.key} href={link.href} className="text-sm font-medium hover:text-accent">
              {t(link.key)}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            className="rounded p-2 hover:bg-stone-100"
            aria-label={t('nav.search')}
            onClick={() => setSearchOpen((v) => !v)}
          >
            <Search className="h-5 w-5" aria-hidden />
          </button>

          <a
            href="#/admin"
            className="hidden rounded p-2 hover:bg-stone-100 sm:block"
            aria-label={t('nav.account')}
            title={t('nav.account')}
          >
            <User className="h-5 w-5" aria-hidden />
          </a>

          <button
            type="button"
            className="rounded p-2 text-sm font-semibold hover:bg-stone-100"
            aria-label={`${t('nav.language')}: ${lang === 'mk' ? 'MK' : 'EN'}`}
            onClick={() => setLang(lang === 'mk' ? 'en' : 'mk')}
          >
            {lang === 'mk' ? 'EN' : 'МК'}
          </button>

          <button
            type="button"
            className="relative rounded p-2 hover:bg-stone-100"
            aria-label={`${t('nav.cart')}${cart.item_count > 0 ? ` (${cart.item_count})` : ''}`}
            onClick={openDrawer}
          >
            <ShoppingBag className="h-5 w-5" aria-hidden />
            {cart.item_count > 0 && (
              <span
                className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white"
                aria-hidden
              >
                {cart.item_count}
              </span>
            )}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-stone-200 bg-white p-4">
          <form onSubmit={submitSearch} className="mx-auto flex max-w-2xl gap-2" role="search">
            <label htmlFor="header-search" className="sr-only">
              {t('nav.search')}
            </label>
            <input
              id="header-search"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('category.searchPlaceholder')}
              className="flex-1 rounded-lg border border-stone-300 px-4 py-2 text-sm focus:border-accent"
              autoFocus
            />
            <button
              type="submit"
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800"
            >
              {t('nav.search')}
            </button>
          </form>
        </div>
      )}

      {menuOpen && (
        <nav
          className="border-t border-stone-200 bg-white lg:hidden"
          aria-label="Mobile navigation"
        >
          <ul className="space-y-1 p-4">
            {NAV_LINKS.map((link) => (
              <li key={link.key}>
                <a
                  href={link.href}
                  className="block rounded px-3 py-2 text-sm font-medium hover:bg-stone-100"
                  onClick={() => setMenuOpen(false)}
                >
                  {t(link.key)}
                </a>
              </li>
            ))}
            <li>
              <a
                href="#/cart"
                className="block rounded px-3 py-2 text-sm font-medium hover:bg-stone-100"
                onClick={() => setMenuOpen(false)}
              >
                {t('nav.cart')}
              </a>
            </li>
            <li>
              <a
                href="#/admin"
                className="block rounded px-3 py-2 text-sm font-medium hover:bg-stone-100"
                onClick={() => setMenuOpen(false)}
              >
                {t('nav.account')}
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
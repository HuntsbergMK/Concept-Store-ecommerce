import { Facebook, Instagram, Twitter } from 'lucide-react';
import { useI18n } from '../i18n';

export function Footer() {
  const { t } = useI18n();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-stone-200 bg-charcoal text-stone-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-display text-lg font-bold text-white">
              CONCEPT<span className="text-accent">.</span>
            </p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-stone-400">{t('footer.blurb')}</p>
            <div className="mt-5 flex items-center gap-3">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="rounded-full border border-stone-700 p-2 text-stone-400 transition-colors hover:border-accent hover:text-accent"
              >
                <Instagram className="h-4 w-4" aria-hidden />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="rounded-full border border-stone-700 p-2 text-stone-400 transition-colors hover:border-accent hover:text-accent"
              >
                <Facebook className="h-4 w-4" aria-hidden />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Twitter / X"
                className="rounded-full border border-stone-700 p-2 text-stone-400 transition-colors hover:border-accent hover:text-accent"
              >
                <Twitter className="h-4 w-4" aria-hidden />
              </a>
            </div>
          </div>
          <nav aria-label={t('footer.shopTitle')}>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">{t('footer.shopTitle')}</p>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <a href="#/category/" className="hover:text-accent">
                  {t('footer.linkAll')}
                </a>
              </li>
              <li>
                <a href="#/collections" className="hover:text-accent">
                  {t('nav.collections')}
                </a>
              </li>
              <li>
                <a href="#/lookbook" className="hover:text-accent">
                  {t('nav.lookbook')}
                </a>
              </li>
            </ul>
          </nav>
          <nav aria-label={t('footer.companyTitle')}>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">{t('footer.companyTitle')}</p>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <a href="#/about" className="hover:text-accent">
                  {t('footer.about')}
                </a>
              </li>
              <li>
                <a href="#/contact" className="hover:text-accent">
                  {t('footer.contact')}
                </a>
              </li>
              <li>
                <a href="#/shipping" className="hover:text-accent">
                  {t('footer.shipping')}
                </a>
              </li>
            </ul>
          </nav>
          <nav aria-label={t('footer.legalTitle')}>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">{t('footer.legalTitle')}</p>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <a href="#/terms" className="hover:text-accent">
                  {t('footer.terms')}
                </a>
              </li>
              <li>
                <a href="#/privacy" className="hover:text-accent">
                  {t('footer.privacy')}
                </a>
              </li>
            </ul>
          </nav>
        </div>
        <p className="mt-10 border-t border-stone-700 pt-6 text-center text-xs text-stone-500">
          {t('footer.copyright', { year })}
        </p>
      </div>
    </footer>
  );
}
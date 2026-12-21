import { useI18n } from '../i18n';

export function Footer() {
  const { t } = useI18n();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-stone-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-lg font-bold">
              CONCEPT<span className="text-accent">.</span>
            </p>
            <p className="mt-2 text-sm text-stone-500">{t('hero.subtitle')}</p>
          </div>
          <nav aria-label={t('footer.about')}>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="#/" className="hover:text-accent">
                  {t('footer.about')}
                </a>
              </li>
              <li>
                <a href="#/" className="hover:text-accent">
                  {t('footer.contact')}
                </a>
              </li>
            </ul>
          </nav>
          <nav aria-label={t('footer.terms')}>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="#/" className="hover:text-accent">
                  {t('footer.terms')}
                </a>
              </li>
              <li>
                <a href="#/" className="hover:text-accent">
                  {t('footer.privacy')}
                </a>
              </li>
            </ul>
          </nav>
          <nav aria-label={t('footer.shipping')}>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="#/" className="hover:text-accent">
                  {t('footer.shipping')}
                </a>
              </li>
              <li>
                <a href="#/" className="hover:text-accent">
                  {t('footer.returns')}
                </a>
              </li>
            </ul>
          </nav>
        </div>
        <p className="mt-8 border-t border-stone-200 pt-6 text-center text-xs text-stone-400">
          {t('footer.copyright', { year })}
        </p>
      </div>
    </footer>
  );
}
// Admin shell: login gate + section nav + lazy-ish section switch.
// Sections map to #/admin/<section>; unauthenticated visitors see a login form.
import { useState } from 'react';
import { LayoutDashboard, Package, ReceiptText, Tags, Ticket, LogIn, LogOut, GalleryVerticalEnd, Images, Award } from 'lucide-react';
import { useI18n } from '../i18n';
import { useAuth } from '../context/auth';
import { navigate, type Route } from '../router';
import { AdminProductsPage } from './AdminProductsPage';
import { AdminOrdersPage } from './AdminOrdersPage';
import { AdminCategoriesPage } from './AdminCategoriesPage';
import { AdminCollectionsPage } from './AdminCollectionsPage';
import { AdminLooksPage } from './AdminLooksPage';
import { AdminBrandsPage } from './AdminBrandsPage';
import { AdminPromosPage } from './AdminPromosPage';

type Section = NonNullable<Route['adminSection']>;

const SECTIONS: Array<{ id: Section; icon: typeof Package; labelKey: string }> = [
  { id: 'dashboard', icon: LayoutDashboard, labelKey: 'admin.navDashboard' },
  { id: 'products', icon: Package, labelKey: 'admin.navProducts' },
  { id: 'orders', icon: ReceiptText, labelKey: 'admin.navOrders' },
  { id: 'categories', icon: Tags, labelKey: 'admin.navCategories' },
  { id: 'collections', icon: GalleryVerticalEnd, labelKey: 'admin.navCollections' },
  { id: 'looks', icon: Images, labelKey: 'admin.looks' },
  { id: 'brands', icon: Award, labelKey: 'admin.navBrands' },
  { id: 'promos', icon: Ticket, labelKey: 'admin.navPromos' },
];

function LoginForm() {
  const { t } = useI18n();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email.trim(), password);
    } catch {
      setError(t('admin.loginFailed'));
    } finally {
      setBusy(false);
    }
  };

  const inputCls =
    'w-full rounded border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500';

  return (
    <div className="mx-auto max-w-sm px-4 py-24">
      <h1 className="mb-6 text-center text-2xl font-bold text-stone-900">{t('admin.loginTitle')}</h1>
      <form onSubmit={(ev) => void submit(ev)} className="space-y-4">
        <div>
          <label htmlFor="admin-email" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
            {t('admin.email')}
          </label>
          <input
            id="admin-email"
            type="email"
            required
            autoComplete="username"
            className={inputCls}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="admin-password" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">
            {t('admin.password')}
          </label>
          <input
            id="admin-password"
            type="password"
            required
            autoComplete="current-password"
            className={inputCls}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && (
          <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
        >
          <LogIn size={16} aria-hidden="true" />
          {busy ? t('common.loading') : t('admin.loginButton')}
        </button>
      </form>
    </div>
  );
}

function Dashboard() {
  const { t } = useI18n();
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {SECTIONS.filter((s) => s.id !== 'dashboard').map((s) => (
        <a
          key={s.id}
          href={`#/admin/${s.id}`}
          className="flex items-center gap-3 rounded-lg border border-stone-200 bg-white p-5 text-sm font-semibold text-stone-800 hover:border-stone-400"
        >
          <s.icon size={20} className="text-brand" aria-hidden="true" />
          {t(s.labelKey)}
        </a>
      ))}
    </div>
  );
}

export function AdminPage({ section }: { section: Section }) {
  const { t } = useI18n();
  const { user, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center text-stone-500" role="status">
        {t('common.loading')}
      </div>
    );
  }

  if (!user) {
    return <LoginForm />;
  }

  const active = section ?? 'dashboard';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
        <nav className="flex flex-wrap gap-1" aria-label={t('admin.title')}>
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#/admin/${s.id}`}
              aria-current={active === s.id ? 'page' : undefined}
              className={`flex items-center gap-1.5 rounded px-3 py-2 text-sm font-medium ${
                active === s.id ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <s.icon size={15} aria-hidden="true" />
              {t(s.labelKey)}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <span className="text-sm text-stone-500">{user.name}</span>
          <button
            type="button"
            onClick={() => void logout().then(() => navigate(''))}
            className="flex items-center gap-1.5 rounded border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            <LogOut size={14} aria-hidden="true" />
            {t('admin.logout')}
          </button>
        </div>
      </div>

      {active === 'dashboard' && <Dashboard />}
      {active === 'products' && <AdminProductsPage />}
      {active === 'orders' && <AdminOrdersPage />}
      {active === 'categories' && <AdminCategoriesPage />}
      {active === 'collections' && <AdminCollectionsPage />}
      {active === 'looks' && <AdminLooksPage />}
      {active === 'brands' && <AdminBrandsPage />}
      {active === 'promos' && <AdminPromosPage />}
    </div>
  );
}
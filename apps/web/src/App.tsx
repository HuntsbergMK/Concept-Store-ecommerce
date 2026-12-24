import { useHashRoute } from './router';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { CategoryPage } from './pages/CategoryPage';
import { ProductPage } from './pages/ProductPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmPage } from './pages/OrderConfirmPage';
import { AdminPage } from './pages/AdminPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { TermsPage } from './pages/TermsPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ShippingPage } from './pages/ShippingPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { LookbookPage } from './pages/LookbookPage';
import { BrandsPage } from './pages/BrandsPage';

export default function App() {
  const route = useHashRoute();

  let page: React.ReactNode;
  switch (route.view) {
    case 'category':
      page = <CategoryPage slug={route.slug} />;
      break;
    case 'catalog':
      page = <CatalogPage newOnly={route.filter === 'new'} initialQuery={route.query} initialLook={route.look} />;
      break;
    case 'product':
      page = <ProductPage slug={route.slug} />;
      break;
    case 'cart':
      page = <CartPage />;
      break;
    case 'checkout':
      page = <CheckoutPage />;
      break;
    case 'order':
      page = <OrderConfirmPage orderId={route.id} />;
      break;
    case 'admin':
      page = <AdminPage section={route.adminSection ?? 'dashboard'} />;
      break;
    case 'about':
      page = <AboutPage />;
      break;
    case 'contact':
      page = <ContactPage />;
      break;
    case 'terms':
      page = <TermsPage />;
      break;
    case 'privacy':
      page = <PrivacyPage />;
      break;
    case 'shipping':
      page = <ShippingPage />;
      break;
    case 'collections':
      page = <CollectionsPage />;
      break;
    case 'lookbook':
      page = <LookbookPage />;
      break;
    case 'brands':
      page = <BrandsPage />;
      break;
    default:
      page = <HomePage />;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-brand focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <Header />
      <main id="main-content" className="flex-1">
        {page}
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
}
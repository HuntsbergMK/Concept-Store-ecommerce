import { useHashRoute } from './router';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { HomePage } from './pages/HomePage';
import { CategoryPage } from './pages/CategoryPage';
import { ProductPage } from './pages/ProductPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmPage } from './pages/OrderConfirmPage';
import { AdminPage } from './pages/AdminPage';

export default function App() {
  const route = useHashRoute();

  let page: React.ReactNode;
  switch (route.view) {
    case 'category':
      page = <CategoryPage slug={route.slug} />;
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
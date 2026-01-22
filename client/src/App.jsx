import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import SearchPage from './pages/SearchPage';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import ShippingPage from './pages/ShippingPage';
import PaymentPage from './pages/PaymentPage';
import PlaceOrderPage from './pages/PlaceOrderPage';
import OrderPage from './pages/OrderPage';
import DashboardPage from './pages/admin/DashboardPage';
import ProductListPage from './pages/admin/ProductListPage';
import BulkUploadPage from './pages/admin/BulkUploadPage';
import ProductEditPage from './pages/admin/ProductEditPage';
import CategoryListPage from './pages/admin/CategoryListPage';
import CategoryEditPage from './pages/admin/CategoryEditPage';
import OrderListPage from './pages/admin/OrderListPage';
import ContentListPage from './pages/admin/ContentListPage';
import ContentEditPage from './pages/admin/ContentEditPage';
import ProfilePage from './pages/ProfilePage';
import WishlistPage from './pages/WishlistPage';
import GenericPage from './pages/GenericPage';
import Footer from './components/Footer';

function App() {
  return (
    <Router>
      <Header />
      <main style={{ minHeight: '80vh', paddingBottom: '2rem' }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/shipping" element={<ShippingPage />} />
          <Route path="/payment" element={<PaymentPage />} />
          <Route path="/placeorder" element={<PlaceOrderPage />} />
          <Route path="/order/:id" element={<OrderPage />} />
          <Route path="/page/:slug" element={<GenericPage />} />

          <Route path="/admin/dashboard" element={<DashboardPage />} />
          <Route path="/admin/products" element={<ProductListPage />} />
          <Route path="/admin/products/bulk" element={<BulkUploadPage />} />
          <Route path="/admin/product/:id/edit" element={<ProductEditPage />} />
          <Route path="/admin/categories" element={<CategoryListPage />} />
          <Route path="/admin/category/:id/edit" element={<CategoryEditPage />} />
          <Route path="/admin/orders" element={<OrderListPage />} />
          <Route path="/admin/content" element={<ContentListPage />} />
          <Route path="/admin/content/:id/edit" element={<ContentEditPage />} />
        </Routes>
      </main>
      <Footer />
    </Router>
  );
}

export default App;

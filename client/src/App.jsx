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
// Import removed
import OrderListPage from './pages/admin/OrderListPage';
import ContentListPage from './pages/admin/ContentListPage';
import ContentEditPage from './pages/admin/ContentEditPage';
import SiteSettingsPage from './pages/admin/SiteSettingsPage';
import ProfilePage from './pages/ProfilePage';
import WishlistPage from './pages/WishlistPage';
import GenericPage from './pages/GenericPage';
import Footer from './components/Footer';
import AdminLayout from './components/AdminLayout';
import UserListPage from './pages/admin/UserListPage';
import DiscountListPage from './pages/admin/DiscountListPage';
import BannerListPage from './pages/admin/BannerListPage';
import BannerEditPage from './pages/admin/BannerEditPage';
import LocationListPage from './pages/admin/LocationListPage';
import LocationEditPage from './pages/admin/LocationEditPage';
import LocationBulkUploadPage from './pages/admin/LocationBulkUploadPage';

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
          {/* Handles Privacy, Terms, About Us, etc. */}
          <Route path="/page/:slug" element={<GenericPage />} />

          {/* Admin Routes with Sidebar Layout */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="products" element={<ProductListPage />} />
            <Route path="products/bulk" element={<BulkUploadPage />} />
            <Route path="product/:id/edit" element={<ProductEditPage />} />
            <Route path="categories" element={<CategoryListPage />} />
// Route removed
            <Route path="orders" element={<OrderListPage />} />
            <Route path="banners" element={<BannerListPage />} />
            <Route path="banner/create" element={<BannerEditPage />} />
            <Route path="banner/:id/edit" element={<BannerEditPage />} />
            <Route path="content" element={<ContentListPage />} />
            <Route path="content/:id/edit" element={<ContentEditPage />} />

            {/* New Sidebar Placeholders */}
            <Route path="users" element={<UserListPage />} />
            <Route path="discounts" element={<DiscountListPage />} />
            <Route path="coupons" element={<DiscountListPage />} />


            <Route path="locations" element={<LocationListPage />} />
            <Route path="location/bulk" element={<LocationBulkUploadPage />} />
            <Route path="location/create" element={<LocationEditPage />} />
            <Route path="location/:id/edit" element={<LocationEditPage />} />
            <Route path="site-settings" element={<SiteSettingsPage />} />
            <Route path="delivery" element={<div style={{ padding: '2rem' }}><h3>Delivery Management</h3><p>Coming Soon</p></div>} />
          </Route>
        </Routes>
      </main>
      <Footer />
    </Router>
  );
}

export default App;

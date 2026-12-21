import React, { useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { CartDrawer } from './components/storefront/CartDrawer';
import { AIChatWidget } from './components/storefront/AIChatWidget';
import { Home } from './pages/Home';
import { Menu } from './pages/Menu';
import { Checkout } from './pages/Checkout';
import { Login } from './pages/Login';
import { POS } from './pages/POS';
import { Kitchen } from './pages/Kitchen';
import { Rider } from './pages/Rider';
import { Admin } from './pages/Admin';
import { MOCK_MENU_ITEMS, MOCK_ORDERS } from './lib/mockData';
import { CartItem, MenuItem, MenuModifier } from './types/menu';
import { Order, OrderStatus } from './types/order';
import { StaffUser } from './types/user';
import { useTheme } from './hooks/useTheme';

const AppContent: React.FC = () => {
  const location = useLocation();
  const isStaffRoute = ['/pos', '/kitchen', '/rider', '/admin'].some((p) =>
    location.pathname.startsWith(p)
  );

  const { theme, toggleTheme } = useTheme();
  const [menuItems, setMenuItems] = useState<MenuItem[]>(MOCK_MENU_ITEMS);
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(null);

  const handleAddToCart = (
    item: MenuItem,
    quantity: number,
    modifiers: MenuModifier[] = []
  ) => {
    const modSum = modifiers.reduce((s, m) => s + m.price, 0);
    setCart((prev) => [
      ...prev,
      {
        menuItem: item,
        quantity,
        selectedModifiers: modifiers,
        lineTotal: quantity * (item.price + modSum),
      },
    ]);
  };

  const handleUpdateCartQty = (index: number, delta: number) => {
    setCart((prev) => {
      const next = [...prev];
      const target = next[index];
      if (!target) return prev;
      const newQty = target.quantity + delta;
      if (newQty <= 0) return prev.filter((_, i) => i !== index);
      const modSum = target.selectedModifiers.reduce((s, m) => s + m.price, 0);
      next[index] = {
        ...target,
        quantity: newQty,
        lineTotal: newQty * (target.menuItem.price + modSum),
      };
      return next;
    });
  };

  const handleCreateOrder = (order: Order) => {
    setOrders((prev) => [order, ...prev]);
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o
      )
    );
  };

  const handleToggleAvailability = (itemId: string) => {
    setMenuItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? { ...item, isAvailableToday: !item.isAvailableToday }
          : item
      )
    );
  };

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF6EE] text-[#1E2528] transition-colors duration-200 dark:bg-[#14191C] dark:text-[#F8F5EE]">
      {!isStaffRoute && (
        <Navbar
          cartCount={cartCount}
          onOpenCart={() => setCartOpen(true)}
          onOpenVoiceAI={() => setAiOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      )}

      <div className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <Home
                menuItems={menuItems}
                onAddToCart={handleAddToCart}
                onOpenAIChat={() => setAiOpen(true)}
              />
            }
          />
          <Route
            path="/menu"
            element={<Menu menuItems={menuItems} onAddToCart={handleAddToCart} />}
          />
          <Route
            path="/checkout"
            element={
              <Checkout
                cartItems={cart}
                onClearCart={() => setCart([])}
                onCreateOrder={handleCreateOrder}
              />
            }
          />
          <Route
            path="/login"
            element={<Login onLoginSuccess={(u) => setCurrentUser(u)} />}
          />
          <Route
            path="/pos"
            element={
              <POS
                menuItems={menuItems}
                currentUser={currentUser}
                onCreateOrder={handleCreateOrder}
                orders={orders}
              />
            }
          />
          <Route
            path="/kitchen"
            element={
              <Kitchen
                orders={orders}
                onUpdateOrderStatus={handleUpdateOrderStatus}
              />
            }
          />
          <Route
            path="/rider"
            element={
              <Rider
                orders={orders}
                onUpdateOrderStatus={handleUpdateOrderStatus}
              />
            }
          />
          <Route
            path="/admin"
            element={
              <Admin
                menuItems={menuItems}
                onToggleAvailability={handleToggleAvailability}
                orders={orders}
                currentUser={currentUser}
              />
            }
          />
        </Routes>
      </div>

      {!isStaffRoute && <Footer />}

      {!isStaffRoute && (
        <>
          <CartDrawer
            isOpen={cartOpen}
            onClose={() => setCartOpen(false)}
            items={cart}
            onRemoveItem={(idx) => setCart((p) => p.filter((_, i) => i !== idx))}
            onUpdateQuantity={handleUpdateCartQty}
          />
          <AIChatWidget
            menuItems={menuItems}
            onAddToCart={handleAddToCart}
            isOpen={aiOpen}
            onOpenChange={setAiOpen}
          />
        </>
      )}
    </div>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

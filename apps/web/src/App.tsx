import React, { useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { WishlistPage } from './pages/WishlistPage';
import { ProfilePage } from './pages/ProfilePage';
import { ListingWizard } from './features/listing/ListingWizard';
import { AdminConsole } from './pages/admin/AdminConsole';
import { ChatDrawer } from './components/chat/ChatDrawer';

type AppView = 'LANDING' | 'MARKETPLACE' | 'PRODUCT_DETAILS' | 'WISHLIST' | 'SELL' | 'PROFILE' | 'ADMIN';

function AppRouter() {
  const { user, isAuthenticated, isAdmin, openAuthModal } = useAuth();
  const [currentView, setCurrentView] = useState<AppView>('MARKETPLACE');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [navbarSearch, setNavbarSearch] = useState<string>('');
  const [isInboxOpen, setIsInboxOpen] = useState<boolean>(false);

  const handleSelectProduct = (productId: string) => {
    setSelectedProductId(productId);
    setCurrentView('PRODUCT_DETAILS');
  };

  const navigateProtected = (targetView: AppView) => {
    if (!isAuthenticated) {
      openAuthModal(() => setCurrentView(targetView));
      return;
    }
    setCurrentView(targetView);
  };

  const handleOpenMessages = () => {
    if (!isAuthenticated) {
      openAuthModal(() => setIsInboxOpen(true));
      return;
    }
    setIsInboxOpen(true);
  };

  const handleNavbarSearch = (query: string) => {
    setNavbarSearch(query);
    setCurrentView('MARKETPLACE');
  };

  const sharedNavHandlers = {
    onNavigateHome: () => setCurrentView('LANDING'),
    onNavigateMarketplace: () => setCurrentView('MARKETPLACE'),
    onNavigateWishlist: () => navigateProtected('WISHLIST'),
    onNavigateSell: () => navigateProtected('SELL'),
    onNavigateProfile: () => navigateProtected('PROFILE'),
    onNavigateAdmin: () => {
      if (isAdmin) setCurrentView('ADMIN');
    },
    onOpenMessages: handleOpenMessages,
    onSearchSubmit: handleNavbarSearch
  };

  return (
    <>
      {currentView === 'LANDING' && (
        <LandingPage
          onSelectProduct={handleSelectProduct}
          onNavigateMarketplace={() => setCurrentView('MARKETPLACE')}
          onNavigateSell={() => navigateProtected('SELL')}
          onNavigateWishlist={() => navigateProtected('WISHLIST')}
          onNavigateProfile={() => navigateProtected('PROFILE')}
          onNavigateAdmin={() => isAdmin && setCurrentView('ADMIN')}
          onOpenMessages={handleOpenMessages}
        />
      )}

      {currentView === 'MARKETPLACE' && (
        <MarketplacePage
          onSelectProduct={handleSelectProduct}
          externalSearch={navbarSearch}
          {...sharedNavHandlers}
        />
      )}

      {currentView === 'PRODUCT_DETAILS' && selectedProductId && (
        <ProductDetailPage
          productId={selectedProductId}
          onBack={() => setCurrentView('MARKETPLACE')}
          {...sharedNavHandlers}
        />
      )}

      {currentView === 'WISHLIST' && (
        <WishlistPage
          onSelectProduct={handleSelectProduct}
          {...sharedNavHandlers}
        />
      )}

      {currentView === 'SELL' && (
        <ListingWizard
          onSuccess={() => setCurrentView('MARKETPLACE')}
          onCancel={() => setCurrentView('MARKETPLACE')}
          {...sharedNavHandlers}
        />
      )}

      {currentView === 'PROFILE' && (
        <ProfilePage
          onSelectProduct={handleSelectProduct}
          onNavigateMarketplace={() => setCurrentView('MARKETPLACE')}
          onNavigateSell={() => navigateProtected('SELL')}
          onNavigateWishlist={() => navigateProtected('WISHLIST')}
          onNavigateAdmin={() => isAdmin && setCurrentView('ADMIN')}
          onOpenMessages={handleOpenMessages}
        />
      )}

      {currentView === 'ADMIN' && (
        <AdminConsole
          onNavigateMarketplace={() => setCurrentView('MARKETPLACE')}
        />
      )}

      <ChatDrawer
        isOpen={isInboxOpen}
        onClose={() => setIsInboxOpen(false)}
        currentUser={user}
      />
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </QueryClientProvider>
  );
}

import React from 'react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { ProductGrid } from '../components/marketplace/ProductGrid';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useWishlist, useToggleWishlist } from '../hooks/useMarketplace';
import { Heart, ArrowLeft } from 'lucide-react';

export interface WishlistPageProps {
  onSelectProduct: (productId: string) => void;
  onNavigateHome?: () => void;
  onNavigateMarketplace: () => void;
  onNavigateSell?: () => void;
  onNavigateWishlist?: () => void;
  onNavigateProfile?: () => void;
  onNavigateAdmin?: () => void;
  onOpenMessages?: () => void;
  onSearchSubmit?: (query: string) => void;
}

export function WishlistPage({
  onSelectProduct,
  onNavigateHome,
  onNavigateMarketplace,
  onNavigateSell,
  onNavigateWishlist,
  onNavigateProfile,
  onNavigateAdmin,
  onOpenMessages,
  onSearchSubmit
}: WishlistPageProps) {
  const { isAuthenticated, openAuthModal } = useAuth();
  const { data: wishlist = [], isLoading, isError, refetch } = useWishlist(isAuthenticated);
  const toggleWishlistMutation = useToggleWishlist();

  const wishlistIds = wishlist.map((p: any) => p.id);

  return (
    <div className="min-h-screen bg-[#0C0D10] text-[#FAFAF9] flex flex-col font-sans selection:bg-[#D4FF00] selection:text-[#0C0D10]">
      <Navbar
        activeView="WISHLIST"
        onNavigateHome={onNavigateHome}
        onNavigateMarketplace={onNavigateMarketplace}
        onOpenCreateListing={() => (onNavigateSell ? onNavigateSell() : openAuthModal())}
        onNavigateWishlist={onNavigateWishlist}
        onNavigateProfile={onNavigateProfile}
        onNavigateAdmin={onNavigateAdmin}
        onOpenMessages={onOpenMessages}
        onSearchSubmit={onSearchSubmit}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-6">
        <div className="flex items-center justify-between surface-panel rounded-xl p-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#FAFAF9] flex items-center gap-2">
              <Heart className="w-6 h-6 text-[#FF4D4D] fill-[#FF4D4D]" /> Saved Wishlist
            </h1>
            <p className="text-xs text-[#8E95A5] mt-1">Bookmarked campus items and seller offers.</p>
          </div>

          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />} onClick={onNavigateMarketplace}>
            Back to Marketplace
          </Button>
        </div>

        <ProductGrid
          products={wishlist}
          isLoading={isLoading}
          isError={isError}
          onRetry={refetch}
          onProductClick={onSelectProduct}
          onWishlistToggle={(productId) => toggleWishlistMutation.mutate(productId)}
          wishlistIds={wishlistIds}
        />
      </main>

      <Footer />
    </div>
  );
}

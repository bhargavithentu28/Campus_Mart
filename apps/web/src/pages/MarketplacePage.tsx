import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { ProductGrid } from '../components/marketplace/ProductGrid';
import { FilterSidebar } from '../components/marketplace/FilterSidebar';
import { SearchAutocomplete } from '../components/discovery/SearchAutocomplete';
import { SavedSearchesModal } from '../components/discovery/SavedSearchesModal';
import { CampusTrendsWidget } from '../components/discovery/CampusTrendsWidget';
import { CampusHeatmapWidget } from '../components/discovery/CampusHeatmapWidget';
import { useAuth } from '../context/AuthContext';
import { useProducts, useCategories, useWishlist, useToggleWishlist, ProductFilters } from '../hooks/useMarketplace';
import { Bookmark, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { api } from '../lib/api';

export interface MarketplacePageProps {
  onSelectProduct: (productId: string) => void;
  onNavigateHome: () => void;
  onNavigateMarketplace?: () => void;
  onNavigateSell?: () => void;
  onNavigateWishlist?: () => void;
  onNavigateProfile?: () => void;
  onNavigateAdmin?: () => void;
  onOpenMessages?: () => void;
  onSearchSubmit?: (query: string) => void;
  externalSearch?: string;
}

export function MarketplacePage({
  onSelectProduct,
  onNavigateHome,
  onNavigateMarketplace,
  onNavigateSell,
  onNavigateWishlist,
  onNavigateProfile,
  onNavigateAdmin,
  onOpenMessages,
  onSearchSubmit,
  externalSearch
}: MarketplacePageProps) {
  const { user: currentUser, isAuthenticated, openAuthModal } = useAuth();

  const [filters, setFilters] = useState<ProductFilters>({
    page: 1,
    limit: 12,
    sort: 'latest'
  });

  const [isSavedModalOpen, setIsSavedModalOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [savedSearches, setSavedSearches] = useState<any[]>([]);

  useEffect(() => {
    if (externalSearch !== undefined && externalSearch !== filters.search) {
      setFilters((prev) => ({ ...prev, search: externalSearch || undefined, page: 1 }));
    }
  }, [externalSearch]);

  const { data: productData, isLoading, isError, refetch } = useProducts(filters);
  const { data: categories = [] } = useCategories();
  const { data: wishlist = [] } = useWishlist(isAuthenticated);
  const toggleWishlistMutation = useToggleWishlist();

  const wishlistIds = wishlist.map((p: any) => p.id);

  // Fetch search history & saved searches when authenticated
  useEffect(() => {
    if (currentUser) {
      api
        .get('/search/history')
        .then((res) => {
          if (res.data.history) {
            setRecentSearches(res.data.history.map((h: any) => h.query));
          }
        })
        .catch(() => {});

      api
        .get('/search/saved')
        .then((res) => {
          if (res.data.saved) {
            setSavedSearches(res.data.saved);
          }
        })
        .catch(() => {});
    } else {
      setRecentSearches([]);
      setSavedSearches([]);
    }
  }, [currentUser]);

  const handleSaveCurrentSearch = async () => {
    if (!currentUser) {
      openAuthModal();
      return;
    }

    try {
      const { data } = await api.post('/search/saved', {
        name: filters.search ? `Query: ${filters.search}` : `Category: ${filters.category || 'All'}`,
        filters
      });
      if (data.saved) {
        setSavedSearches((prev) => [data.saved, ...prev]);
        setIsSavedModalOpen(true);
      }
    } catch (err) {
      console.error('Failed to save search:', err);
    }
  };

  const handleResetFilters = () => {
    setFilters({ page: 1, limit: 12, sort: 'latest' });
  };

  const products = productData?.products || [];
  const pagination = productData?.pagination || { page: 1, totalPages: 1 };

  return (
    <div className="min-h-screen bg-[#0C0D10] text-[#FAFAF9] flex flex-col font-sans selection:bg-[#D4FF00] selection:text-[#0C0D10]">
      <Navbar
        activeView="MARKETPLACE"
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
        {/* Header Hero Banner */}
        <div className="surface-panel rounded-xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-[#262934]">
          <div className="max-w-xl space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#FAFAF9]">
              Buy, sell, & rent gear with students at your university.
            </h1>
            <p className="text-xs text-[#8E95A5] leading-relaxed">
              Direct campus handoffs for textbooks, cycles, lab kits, and hostel gear. Verified peer listings only.
            </p>
          </div>

          <div className="w-full md:w-96 flex items-center gap-2">
            <SearchAutocomplete
              query={filters.search || ''}
              onQueryChange={(q) => setFilters((prev) => ({ ...prev, search: q || undefined, page: 1 }))}
              onSelectQuery={(q) => setFilters((prev) => ({ ...prev, search: q, page: 1 }))}
              onAiFilters={(aiFilters) =>
                setFilters((prev) => ({
                  ...prev,
                  search: aiFilters.search || prev.search,
                  category: aiFilters.category || prev.category,
                  maxPrice: aiFilters.maxPrice ?? prev.maxPrice,
                  minPrice: aiFilters.minPrice ?? prev.minPrice,
                  transactionType: aiFilters.transactionType || prev.transactionType,
                  page: 1
                }))
              }
              onSelectProduct={onSelectProduct}
              recentTerms={recentSearches}
              onClearRecent={() => {
                setRecentSearches([]);
                api.delete('/search/history').catch(() => {});
              }}
            />

            <button
              onClick={() => {
                if (!currentUser) openAuthModal();
                else setIsSavedModalOpen(true);
              }}
              className="flex-shrink-0 p-2.5 rounded-lg bg-[#1C1E26] hover:bg-[#262934] border border-[#262934] text-[#FAFAF9] transition-colors"
              title="Saved Searches"
            >
              <Bookmark className="w-4 h-4 text-[#D4FF00]" />
            </button>
          </div>
        </div>

        {/* Popular Tags / Trends Strip */}
        <CampusTrendsWidget
          onSelectCategory={(slug) => setFilters((prev) => ({ ...prev, category: slug, page: 1 }))}
        />

        {/* Active Filter Chips Bar */}
        {(filters.category || filters.transactionType || filters.search || filters.minPrice || filters.maxPrice) && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-display font-semibold text-[#8E95A5]">Active Filters:</span>
            {filters.category && (
              <span className="inline-flex items-center gap-1.5 text-xs bg-[#1C1E26] text-[#D4FF00] px-2.5 py-1 rounded-lg border border-[#D4FF00]/30 font-semibold">
                Category: {filters.category}
                <X className="w-3 h-3 cursor-pointer hover:text-white" onClick={() => setFilters((prev) => ({ ...prev, category: undefined }))} />
              </span>
            )}
            {filters.transactionType && (
              <span className="inline-flex items-center gap-1.5 text-xs bg-[#1C1E26] text-[#FAFAF9] px-2.5 py-1 rounded-lg border border-[#262934] font-semibold">
                Mode: {filters.transactionType}
                <X className="w-3 h-3 cursor-pointer hover:text-white" onClick={() => setFilters((prev) => ({ ...prev, transactionType: undefined }))} />
              </span>
            )}
            {filters.search && (
              <span className="inline-flex items-center gap-1.5 text-xs bg-[#1C1E26] text-[#FAFAF9] px-2.5 py-1 rounded-lg border border-[#262934]">
                Search: "{filters.search}"
                <X className="w-3 h-3 cursor-pointer hover:text-white" onClick={() => setFilters((prev) => ({ ...prev, search: undefined }))} />
              </span>
            )}
            {(filters.minPrice !== undefined || filters.maxPrice !== undefined) && (
              <span className="inline-flex items-center gap-1.5 text-xs bg-[#1C1E26] text-[#FAFAF9] px-2.5 py-1 rounded-lg border border-[#262934]">
                Price: ₹{filters.minPrice ?? 0} - ₹{filters.maxPrice ?? '∞'}
                <X
                  className="w-3 h-3 cursor-pointer hover:text-white"
                  onClick={() => setFilters((prev) => ({ ...prev, minPrice: undefined, maxPrice: undefined }))}
                />
              </span>
            )}

            <button
              onClick={handleSaveCurrentSearch}
              className="text-xs text-[#D4FF00] hover:underline font-semibold ml-2"
            >
              Save Search
            </button>

            <button
              onClick={handleResetFilters}
              className="text-xs text-[#FF4D4D] hover:underline font-semibold ml-2"
            >
              Clear All
            </button>
          </div>
        )}

        {/* Main Feed Container */}
        <div className="flex flex-col lg:flex-row gap-6 pt-2">
          <FilterSidebar
            filters={filters}
            onChange={(newFilters) => setFilters(newFilters)}
            onReset={handleResetFilters}
            categories={categories}
            onAddNewItem={() => (onNavigateSell ? onNavigateSell() : openAuthModal())}
          />

          <div className="flex-1 space-y-6">
            <ProductGrid
              products={products}
              isLoading={isLoading}
              isError={isError}
              onRetry={refetch}
              onProductClick={onSelectProduct}
              onAddNewItem={() => (onNavigateSell ? onNavigateSell() : openAuthModal())}
              onWishlistToggle={(productId) => {
                if (!currentUser) {
                  openAuthModal();
                } else {
                  toggleWishlistMutation.mutate(productId);
                }
              }}
              wishlistIds={wishlistIds}
            />

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between pt-6 border-t border-[#262934]">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => setFilters((prev) => ({ ...prev, page: Math.max(1, (prev.page || 1) - 1) }))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1C1E26] hover:bg-[#262934] disabled:opacity-40 text-xs font-semibold text-[#FAFAF9] border border-[#262934] transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>

                <span className="text-xs font-mono text-[#8E95A5]">
                  Page {pagination.page} of {pagination.totalPages}
                </span>

                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1C1E26] hover:bg-[#262934] disabled:opacity-40 text-xs font-semibold text-[#FAFAF9] border border-[#262934] transition-colors"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        <CampusHeatmapWidget />
      </main>

      <Footer />

      <SavedSearchesModal
        isOpen={isSavedModalOpen}
        onClose={() => setIsSavedModalOpen(false)}
        savedSearches={savedSearches}
        onApplySavedSearch={(newFilters) => setFilters((prev) => ({ ...prev, ...newFilters, page: 1 }))}
        onDeleteSavedSearch={async (id) => {
          setSavedSearches((prev) => prev.filter((s) => s.id !== id));
          await api.delete(`/search/saved/${id}`).catch(() => {});
        }}
      />
    </div>
  );
}

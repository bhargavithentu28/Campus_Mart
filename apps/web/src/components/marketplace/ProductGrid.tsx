import React from 'react';
import { ProductCard } from './ProductCard';
import { ProductCardSkeleton } from '../ui/Skeleton';
import { PackageSearch, AlertCircle, RefreshCw, Plus } from 'lucide-react';

export interface ProductGridProps {
  products?: any[];
  isLoading: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onProductClick: (productId: string) => void;
  onWishlistToggle?: (productId: string) => void;
  onAddNewItem?: () => void;
  wishlistIds?: string[];
}

export function ProductGrid({
  products,
  isLoading,
  isError,
  onRetry,
  onProductClick,
  onWishlistToggle,
  onAddNewItem,
  wishlistIds = []
}: ProductGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 9 }).map((_, idx) => (
          <ProductCardSkeleton key={idx} />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="surface-panel rounded-xl p-12 text-center max-w-md mx-auto my-12 space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#1C1E26] text-[#FF4D4D] flex items-center justify-center mx-auto border border-[#262934]">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="font-display text-lg font-bold text-[#FAFAF9]">Failed to load marketplace listings</h3>
        <p className="text-xs text-[#8E95A5]">Please check your network connection or verify that the API server is online.</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1E26] hover:bg-[#262934] border border-[#262934] text-[#FAFAF9] text-xs font-semibold transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
        )}
      </div>
    );
  }

  if (!products || products.length === 0) {
    return (
      <div className="surface-panel rounded-xl p-12 text-center max-w-md mx-auto my-12 space-y-5">
        <div className="w-14 h-14 rounded-xl bg-[#1C1E26] text-[#D4FF00] flex items-center justify-center mx-auto border border-[#262934]">
          <PackageSearch className="w-7 h-7" />
        </div>
        <div>
          <h3 className="font-display text-lg font-bold text-[#FAFAF9]">No campus listings found</h3>
          <p className="text-xs text-[#8E95A5] mt-1">Try adjusting your filters or post the first listing for this category.</p>
        </div>
        {onAddNewItem && (
          <button
            onClick={onAddNewItem}
            className="w-full py-2.5 px-4 rounded-lg bg-[#D4FF00] hover:bg-[#c6ef00] text-[#0C0D10] font-display font-bold text-xs transition-colors flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Post Unlisted Item</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {/* Plus Card for adding unlisted item */}
      {onAddNewItem && (
        <div
          onClick={onAddNewItem}
          className="group surface-card rounded-xl p-5 border-2 border-dashed border-[#262934] hover:border-[#D4FF00]/60 bg-[#14161C]/50 hover:bg-[#171921] transition-all cursor-pointer flex flex-col justify-between items-center text-center min-h-[300px]"
        >
          <div className="w-full flex justify-start">
            <span className="text-[10px] font-display font-bold px-2 py-0.5 rounded bg-[#1C1E26] text-[#D4FF00] border border-[#262934] uppercase tracking-wider">
              Item Not Listed?
            </span>
          </div>

          <div className="my-auto space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#D4FF00] text-[#0C0D10] flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
              <Plus className="w-6 h-6 stroke-[3]" />
            </div>

            <div className="space-y-1">
              <h4 className="font-display text-base font-bold text-[#FAFAF9] group-hover:text-[#D4FF00] transition-colors">
                List an Unlisted Item
              </h4>
              <p className="text-xs text-[#8E95A5] max-w-[200px] mx-auto leading-relaxed font-sans">
                Looking for something specific? Post your item or request it from campus peers.
              </p>
            </div>
          </div>

          <button className="w-full py-2 px-4 rounded-lg bg-[#1C1E26] hover:bg-[#D4FF00] hover:text-[#0C0D10] border border-[#262934] text-[#FAFAF9] font-display font-bold text-xs transition-colors">
            + Post Unlisted Item
          </button>
        </div>
      )}

      {/* Render Product Cards */}
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          isWishlisted={wishlistIds.includes(product.id)}
          onClick={onProductClick}
          onWishlistToggle={onWishlistToggle}
        />
      ))}
    </div>
  );
}

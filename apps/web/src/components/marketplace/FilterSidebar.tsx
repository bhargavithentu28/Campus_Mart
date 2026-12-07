import React from 'react';
import { Filter, RotateCcw, Plus } from 'lucide-react';
import { ProductFilters } from '../../hooks/useMarketplace';

export interface FilterSidebarProps {
  filters: ProductFilters;
  onChange: (newFilters: ProductFilters) => void;
  onReset: () => void;
  categories?: Array<{ name: string; slug: string; icon?: string; _count?: { products: number } }>;
  onAddNewItem?: () => void;
}

export function FilterSidebar({
  filters,
  onChange,
  onReset,
  categories = [],
  onAddNewItem
}: FilterSidebarProps) {
  const transactionTypes = [
    { label: 'All Modes', value: '' },
    { label: 'Buy Direct', value: 'BUY' },
    { label: 'Rent Semester', value: 'RENT' },
    { label: 'Short Borrow', value: 'BORROW' },
    { label: 'Exchange Barter', value: 'EXCHANGE' },
    { label: 'Free Giveaway', value: 'DONATE' }
  ];

  const sortOptions = [
    { label: 'Newest First', value: 'latest' },
    { label: 'Price: Low to High', value: 'price_asc' },
    { label: 'Price: High to Low', value: 'price_desc' },
    { label: 'Most Popular', value: 'popular' }
  ];

  return (
    <aside className="w-full lg:w-64 surface-panel rounded-xl p-4 space-y-6 flex-shrink-0">
      <div className="flex items-center justify-between pb-3 border-b border-[#262934]">
        <h3 className="font-display text-xs font-bold text-[#FAFAF9] uppercase tracking-wider flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-[#D4FF00]" /> Filters & Sort
        </h3>
        <button
          onClick={onReset}
          className="text-[11px] text-[#8E95A5] hover:text-[#D4FF00] transition-colors flex items-center gap-1"
        >
          <RotateCcw className="w-3 h-3" /> Reset
        </button>
      </div>

      {/* Sort Selector */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-display font-semibold text-[#8E95A5] uppercase tracking-wider">
          Sort By
        </label>
        <select
          value={filters.sort || 'latest'}
          onChange={(e) => onChange({ ...filters, sort: e.target.value })}
          className="w-full surface-input text-xs rounded-lg px-2.5 py-2 text-[#FAFAF9] focus:outline-none"
        >
          {sortOptions.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[#14161C] text-[#FAFAF9]">
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Transaction Mode Selector */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-display font-semibold text-[#8E95A5] uppercase tracking-wider">
          Transaction Mode
        </label>
        <div className="space-y-1">
          {transactionTypes.map((type) => {
            const isActive = (filters.transactionType || '') === type.value;
            return (
              <button
                key={type.value}
                onClick={() => onChange({ ...filters, transactionType: type.value || undefined, page: 1 })}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-[#D4FF00] text-[#0C0D10] font-bold'
                    : 'text-[#8E95A5] hover:text-[#FAFAF9] hover:bg-[#1C1E26]'
                }`}
              >
                {type.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Filter */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-display font-semibold text-[#8E95A5] uppercase tracking-wider">
          Price Range (₹)
        </label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="Min"
            value={filters.minPrice || ''}
            onChange={(e) => onChange({ ...filters, minPrice: e.target.value ? parseFloat(e.target.value) : undefined, page: 1 })}
            className="w-full surface-input text-xs rounded-lg px-2.5 py-1.5 placeholder:text-[#525866]"
          />
          <span className="text-[#525866] text-xs">-</span>
          <input
            type="number"
            placeholder="Max"
            value={filters.maxPrice || ''}
            onChange={(e) => onChange({ ...filters, maxPrice: e.target.value ? parseFloat(e.target.value) : undefined, page: 1 })}
            className="w-full surface-input text-xs rounded-lg px-2.5 py-1.5 placeholder:text-[#525866]"
          />
        </div>
      </div>

      {/* Category List */}
      {categories.length > 0 && (
        <div className="space-y-1.5">
          <label className="block text-[11px] font-display font-semibold text-[#8E95A5] uppercase tracking-wider">
            Categories
          </label>
          <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
            <button
              onClick={() => onChange({ ...filters, category: undefined, page: 1 })}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                !filters.category
                  ? 'bg-[#1C1E26] text-[#D4FF00] border border-[#D4FF00]/40 font-bold'
                  : 'text-[#8E95A5] hover:text-[#FAFAF9] hover:bg-[#1C1E26]'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => {
              const isActive = filters.category === cat.slug;
              return (
                <button
                  key={cat.slug}
                  onClick={() => onChange({ ...filters, category: cat.slug, page: 1 })}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center justify-between ${
                    isActive
                      ? 'bg-[#1C1E26] text-[#D4FF00] border border-[#D4FF00]/40 font-bold'
                      : 'text-[#8E95A5] hover:text-[#FAFAF9] hover:bg-[#1C1E26]'
                  }`}
                >
                  <span>{cat.name}</span>
                  {cat._count?.products !== undefined && (
                    <span className="text-[10px] bg-[#0C0D10] px-1.5 py-0.5 rounded text-[#8E95A5]">
                      {cat._count.products}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Plus button to add unlisted item */}
      {onAddNewItem && (
        <div className="pt-2 border-t border-[#262934]">
          <button
            onClick={onAddNewItem}
            className="w-full py-2 px-3 rounded-lg bg-[#D4FF00] hover:bg-[#c6ef00] text-[#0C0D10] text-xs font-display font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Post Unlisted Item</span>
          </button>
        </div>
      )}
    </aside>
  );
}

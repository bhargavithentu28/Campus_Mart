import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Plus,
  User,
  ShoppingBag,
  Heart,
  MessageSquare,
  ShieldCheck,
  LogOut,
  Store
} from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { useAuth } from '../../context/AuthContext';

export interface NavbarProps {
  user?: any;
  onOpenAuth?: () => void;
  onOpenCreateListing?: () => void;
  onNavigateHome?: () => void;
  onNavigateMarketplace?: () => void;
  onNavigateWishlist?: () => void;
  onNavigateProfile?: () => void;
  onNavigateAdmin?: () => void;
  onOpenMessages?: () => void;
  onSearchSubmit?: (query: string) => void;
  activeView?: string;
}

export function Navbar({
  user: propUser,
  onOpenAuth,
  onOpenCreateListing,
  onNavigateHome,
  onNavigateMarketplace,
  onNavigateWishlist,
  onNavigateProfile,
  onNavigateAdmin,
  onOpenMessages,
  onSearchSubmit,
  activeView
}: NavbarProps) {
  const { user: ctxUser, isAdmin, openAuthModal, logout } = useAuth();
  const user = propUser ?? ctxUser;

  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleAuthClick = () => {
    if (onOpenAuth) onOpenAuth();
    else openAuthModal();
  };

  const handleSearchFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit(searchQuery.trim());
    } else if (onNavigateMarketplace) {
      onNavigateMarketplace();
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0C0D10]/95 backdrop-blur-md border-b border-[#262934]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => (onNavigateMarketplace ? onNavigateMarketplace() : onNavigateHome?.())}
            className="flex items-center gap-2.5 group text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-[#D4FF00] text-[#0C0D10] flex items-center justify-center font-display font-extrabold text-lg group-hover:scale-105 transition-transform shadow-md">
              <ShoppingBag className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#FAFAF9]">
                CAMPUSMART
              </span>
              <span className="text-[10px] font-medium text-[#8E95A5] uppercase tracking-wider -mt-1 hidden sm:block">
                Student Marketplace
              </span>
            </div>
          </button>

          <nav className="hidden lg:flex items-center gap-1 pl-2 border-l border-[#262934]">
            {onNavigateMarketplace && (
              <button
                type="button"
                onClick={onNavigateMarketplace}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                  activeView === 'MARKETPLACE'
                    ? 'bg-[#1C1E26] text-[#D4FF00]'
                    : 'text-[#8E95A5] hover:text-[#FAFAF9] hover:bg-[#14161C]'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                Browse
              </button>
            )}
            {onNavigateHome && (
              <button
                type="button"
                onClick={onNavigateHome}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeView === 'LANDING'
                    ? 'bg-[#1C1E26] text-[#D4FF00]'
                    : 'text-[#8E95A5] hover:text-[#FAFAF9] hover:bg-[#14161C]'
                }`}
              >
                About
              </button>
            )}
          </nav>
        </div>

        {/* Quick Search Bar */}
        <form onSubmit={handleSearchFormSubmit} className="hidden md:flex flex-1 max-w-md relative items-center">
          <Search className="w-4 h-4 absolute left-3.5 text-[#8E95A5] pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search books, cycles, lab kits, hostel gear..."
            className="w-full surface-input text-xs rounded-lg pl-10 pr-12 py-2 placeholder:text-[#525866] focus:border-[#D4FF00] transition-colors"
          />
          <kbd className="absolute right-3 px-1.5 py-0.5 text-[10px] font-mono text-[#8E95A5] bg-[#1C1E26] rounded border border-[#262934]">
            ⌘K
          </kbd>
        </form>

        {/* Navigation Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {onNavigateWishlist && (
            <button
              type="button"
              onClick={onNavigateWishlist}
              title="Saved Wishlist"
              className={`p-2 rounded-lg border transition-colors ${
                activeView === 'WISHLIST'
                  ? 'bg-[#1C1E26] border-[#D4FF00]/40 text-[#D4FF00]'
                  : 'bg-[#14161C] hover:bg-[#1C1E26] border-[#262934] text-[#8E95A5] hover:text-[#FAFAF9]'
              }`}
            >
              <Heart className="w-4 h-4" />
            </button>
          )}

          {onOpenMessages && (
            <button
              type="button"
              onClick={onOpenMessages}
              title="Messages Inbox"
              className="p-2 rounded-lg bg-[#14161C] hover:bg-[#1C1E26] border border-[#262934] text-[#8E95A5] hover:text-[#FAFAF9] transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
            </button>
          )}

          {isAdmin && onNavigateAdmin && (
            <button
              type="button"
              onClick={onNavigateAdmin}
              title="Admin Console"
              className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                activeView === 'ADMIN'
                  ? 'bg-[#D4FF00]/15 border-[#D4FF00]/40 text-[#D4FF00]'
                  : 'bg-[#14161C] hover:bg-[#1C1E26] border-[#262934] text-[#8E95A5] hover:text-[#FAFAF9]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#D4FF00]" />
              <span>Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCreateListing}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D4FF00] hover:bg-[#c6ef00] text-[#0C0D10] font-display font-bold text-xs transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Post Listing</span>
          </button>

          {user ? (
            <div className="flex items-center gap-2 pl-2 border-l border-[#262934]">
              <button
                type="button"
                onClick={onNavigateProfile}
                className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-[#14161C] transition-colors"
                title="Profile & My Listings"
              >
                <Avatar name={user.name} src={user.avatar} isVerified={true} size="sm" />
                <span className="hidden lg:inline text-xs font-semibold text-[#FAFAF9] max-w-[110px] truncate">
                  {user.name}
                </span>
              </button>
              <button
                type="button"
                onClick={logout}
                title="Sign Out"
                className="p-2 rounded-lg text-[#8E95A5] hover:text-[#FF4D4D] hover:bg-[#14161C] transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAuthClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14161C] hover:bg-[#1C1E26] border border-[#262934] text-[#FAFAF9] text-xs font-semibold transition-colors"
            >
              <User className="w-3.5 h-3.5 text-[#8E95A5]" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

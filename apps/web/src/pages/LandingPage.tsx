import React, { useState } from 'react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { ProductCard } from '../components/marketplace/ProductCard';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../hooks/useMarketplace';
import { Sparkles, ArrowRight } from 'lucide-react';
import { TransactionType, ProductCondition } from '@campusmart/shared-types';

const FALLBACK_FEATURED_PRODUCTS: Array<{
  id: string;
  title: string;
  description: string;
  price: number;
  rentalPrice?: number;
  condition: ProductCondition;
  transactionType: TransactionType;
  pickupLocation: string;
  viewsCount: number;
  images: Array<{ url: string; isPrimary: boolean }>;
  seller: { name: string; isVerified: boolean };
  category: { name: string };
}> = [
  {
    id: 'cycle-1',
    title: 'Hero Sprint 21-Speed Gear Bicycle',
    description: 'Single-hand used mountain bike with front suspension, dual disc brakes, mudguards and gel seat cover.',
    price: 4500,
    rentalPrice: 500,
    condition: 'GOOD',
    transactionType: 'BUY',
    pickupLocation: 'Hostel Block 4 Quad',
    viewsCount: 142,
    images: [{ url: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=800', isPrimary: true }],
    seller: { name: 'Rohan Sharma', isVerified: true },
    category: { name: 'Cycles' }
  },
  {
    id: 'cycle-3',
    title: 'Decathlon Rockrider ST100 Mountain Bike',
    description: 'Sturdy black Decathlon cycle with smooth gear shifts and heavy-duty tires.',
    price: 6200,
    rentalPrice: 600,
    condition: 'GOOD',
    transactionType: 'RENT',
    pickupLocation: 'Main Gate Security Post',
    viewsCount: 210,
    images: [{ url: 'https://images.unsplash.com/photo-1576435728678-68d0fbf94e91?w=800', isPrimary: true }],
    seller: { name: 'Amit Verma', isVerified: true },
    category: { name: 'Cycles' }
  },
  {
    id: 'cycle-2',
    title: 'Firefox Target 27.5T Alloy Wheel MTB',
    description: 'Shimano Tourney 21-gear setup, lightweight aluminum alloy frame.',
    price: 7800,
    condition: 'LIKE_NEW',
    transactionType: 'BUY',
    pickupLocation: 'Mess Hall Parking',
    viewsCount: 98,
    images: [{ url: 'https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=800', isPrimary: true }],
    seller: { name: 'Priya Patel', isVerified: true },
    category: { name: 'Cycles' }
  },
  {
    id: 'cycle-4',
    title: 'Trek Marlin 5 High-Performance Trail Cycle',
    description: 'Premium Trek hydraulic disc brake bicycle. Ideal for long city rides and fast campus travel.',
    price: 18500,
    condition: 'LIKE_NEW',
    transactionType: 'BUY',
    pickupLocation: 'Central Library Stand',
    viewsCount: 310,
    images: [{ url: 'https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?w=800', isPrimary: true }],
    seller: { name: 'Rohan Sharma', isVerified: true },
    category: { name: 'Cycles' }
  }
];

export interface LandingPageProps {
  onSelectProduct?: (productId: string) => void;
  onNavigateMarketplace?: () => void;
  onNavigateSell?: () => void;
  onNavigateWishlist?: () => void;
  onNavigateProfile?: () => void;
  onNavigateAdmin?: () => void;
  onOpenMessages?: () => void;
}

export function LandingPage({
  onSelectProduct,
  onNavigateMarketplace,
  onNavigateSell,
  onNavigateWishlist,
  onNavigateProfile,
  onNavigateAdmin,
  onOpenMessages
}: LandingPageProps) {
  const { user, openAuthModal } = useAuth();
  const [selectedTab, setSelectedTab] = useState<string>('ALL');

  const { data: productData } = useProducts({ limit: 8, sort: 'popular' });
  const featuredSource = productData?.products?.length ? productData.products : FALLBACK_FEATURED_PRODUCTS;

  const filteredProducts = featuredSource
    .filter((p: any) => (selectedTab === 'ALL' ? true : p.transactionType === selectedTab))
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-[#0C0D10] text-[#FAFAF9] flex flex-col font-sans selection:bg-[#D4FF00] selection:text-[#0C0D10]">
      <Navbar
        activeView="LANDING"
        onNavigateMarketplace={onNavigateMarketplace}
        onOpenCreateListing={() => (onNavigateSell ? onNavigateSell() : openAuthModal())}
        onNavigateWishlist={onNavigateWishlist}
        onNavigateProfile={onNavigateProfile}
        onNavigateAdmin={onNavigateAdmin}
        onOpenMessages={onOpenMessages}
      />

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full surface-panel border-[#D4FF00]/30 text-[#D4FF00] text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>The Trusted Peer-to-Peer Marketplace for College Students</span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.08] mb-6">
            Buy, Rent, Exchange & Donate <br />
            <span className="text-[#D4FF00]">Inside Verified Campuses</span>
          </h1>

          <p className="max-w-2xl mx-auto text-[#8E95A5] text-base sm:text-lg mb-8 leading-relaxed">
            Eliminate scam risks and overpriced textbooks. Trade directly with verified students, seniors, and campus clubs using AI pricing suggestions.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Button
              variant="primary"
              size="lg"
              rightIcon={<ArrowRight className="w-5 h-5" />}
              onClick={() => (onNavigateMarketplace ? onNavigateMarketplace() : openAuthModal())}
            >
              Explore Campus Listings
            </Button>
            {!user && (
              <Button variant="outline" size="lg" onClick={() => openAuthModal()}>
                Verify Student Account
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Transaction Modes Selector */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#FAFAF9]">Featured Campus Listings</h2>
            <p className="text-xs text-[#8E95A5]">Hand-picked items verified by AI scam moderation engine</p>
          </div>

          <div className="flex items-center gap-1.5 p-1 surface-panel rounded-lg text-xs">
            {['ALL', 'BUY', 'RENT', 'DONATE'].map((tab) => (
              <button
                key={tab}
                onClick={() => setSelectedTab(tab)}
                className={`px-3 py-1.5 rounded-md font-display font-bold transition-all ${
                  selectedTab === tab
                    ? 'bg-[#D4FF00] text-[#0C0D10]'
                    : 'text-[#8E95A5] hover:text-[#FAFAF9]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredProducts.map((product: any) => (
            <ProductCard
              key={product.id}
              product={product}
              onClick={(id) => (onSelectProduct ? onSelectProduct(id) : onNavigateMarketplace?.())}
            />
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
}

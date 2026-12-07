import React, { useState, useEffect } from 'react';
import { Heart, MapPin } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { TransactionType, ProductCondition } from '@campusmart/shared-types';

export interface ProductCardProps {
  product: {
    id: string;
    title: string;
    description: string;
    price: number;
    rentalPrice?: number;
    condition: ProductCondition;
    transactionType: TransactionType;
    isNegotiable?: boolean;
    pickupLocation: string;
    viewsCount?: number;
    images?: Array<{ url: string; isPrimary: boolean }>;
    seller?: { name: string; avatar?: string; isVerified?: boolean };
    category?: { name: string; icon?: string };
  };
  onWishlistToggle?: (productId: string) => void;
  isWishlisted?: boolean;
  onClick?: (productId: string) => void;
}

export function ProductCard({
  product,
  onWishlistToggle,
  isWishlisted = false,
  onClick
}: ProductCardProps) {
  const [liked, setLiked] = useState(isWishlisted);

  useEffect(() => {
    setLiked(isWishlisted);
  }, [isWishlisted]);

  const primaryImage =
    product.images && product.images.length > 0
      ? product.images[0].url
      : 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLiked(!liked);
    if (onWishlistToggle) onWishlistToggle(product.id);
  };

  const formattedPrice =
    product.transactionType === 'DONATE'
      ? 'FREE'
      : `₹${product.price.toLocaleString('en-IN')}`;

  const modeBadgeColor: Record<string, string> = {
    BUY: 'bg-[#1C1E26] text-[#FAFAF9] border-[#262934]',
    SELL: 'bg-[#1C1E26] text-[#FAFAF9] border-[#262934]',
    RENT: 'bg-[#1C1E26] text-[#D4FF00] border-[#D4FF00]/30',
    BORROW: 'bg-[#1C1E26] text-[#8E95A5] border-[#262934]',
    EXCHANGE: 'bg-[#1C1E26] text-[#D4FF00] border-[#D4FF00]/30',
    DONATE: 'bg-[#D4FF00] text-[#0C0D10] border-[#D4FF00]'
  };

  return (
    <div
      onClick={() => onClick && onClick(product.id)}
      className="surface-card rounded-xl p-3.5 cursor-pointer group flex flex-col justify-between"
    >
      <div>
        {/* Image Frame */}
        <div className="relative w-full h-44 rounded-lg overflow-hidden bg-[#0A0B0E] mb-3">
          <img
            src={primaryImage}
            alt={product.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />

          {/* Clean Functional Mode Tag */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
            <span className={`text-[10px] font-display font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${modeBadgeColor[product.transactionType] || 'bg-[#1C1E26] text-[#FAFAF9] border-[#262934]'}`}>
              {product.transactionType}
            </span>
            {product.condition && (
              <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#0C0D10]/80 text-[#8E95A5] border border-[#262934] backdrop-blur-sm">
                {product.condition.replace('_', ' ')}
              </span>
            )}
          </div>

          {/* Wishlist Heart */}
          <button
            onClick={handleLikeClick}
            className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-[#0C0D10]/70 hover:bg-[#0C0D10] backdrop-blur-md flex items-center justify-center text-[#FAFAF9] transition-colors z-10 border border-[#262934]"
          >
            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-[#FF4D4D] text-[#FF4D4D]' : 'text-[#8E95A5]'}`} />
          </button>
        </div>

        {/* Info */}
        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="font-display text-sm font-bold text-[#FAFAF9] line-clamp-1 group-hover:text-[#D4FF00] transition-colors">
              {product.title}
            </h4>
          </div>
          <p className="text-xs text-[#8E95A5] line-clamp-2 leading-relaxed font-sans">
            {product.description}
          </p>
        </div>
      </div>

      {/* Footer Info */}
      <div className="mt-3 pt-2.5 border-t border-[#262934] flex items-center justify-between">
        <div className="flex flex-col">
          <span className="font-display text-base font-bold text-[#D4FF00] tracking-tight">
            {formattedPrice}
            {product.rentalPrice && product.transactionType === 'RENT' && (
              <span className="text-[10px] text-[#8E95A5] font-sans font-normal"> / mo</span>
            )}
          </span>
          {product.pickupLocation && (
            <span className="text-[10px] text-[#8E95A5] flex items-center gap-1 line-clamp-1">
              <MapPin className="w-2.5 h-2.5 flex-shrink-0" /> {product.pickupLocation}
            </span>
          )}
        </div>

        {product.seller && (
          <Avatar name={product.seller.name} src={product.seller.avatar} isVerified={product.seller.isVerified} size="sm" />
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { ProductGallery } from '../components/marketplace/ProductGallery';
import { SellerCard } from '../components/marketplace/SellerCard';
import { ReportModal } from '../components/marketplace/ReportModal';
import { ChatDrawer } from '../components/chat/ChatDrawer';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { useAuth } from '../context/AuthContext';
import { useProductDetails, useWishlist, useToggleWishlist } from '../hooks/useMarketplace';
import { api } from '../lib/api';
import { ArrowLeft, Heart, MapPin, Flag, Share2, Sparkles, Star, CheckCircle2 } from 'lucide-react';

export interface ProductDetailPageProps {
  productId: string;
  onBack: () => void;
  onNavigateHome?: () => void;
  onNavigateMarketplace: () => void;
  onNavigateSell?: () => void;
  onNavigateWishlist?: () => void;
  onNavigateProfile?: () => void;
  onNavigateAdmin?: () => void;
  onOpenMessages?: () => void;
  onSearchSubmit?: (query: string) => void;
}

export function ProductDetailPage({
  productId,
  onBack,
  onNavigateHome,
  onNavigateMarketplace,
  onNavigateSell,
  onNavigateWishlist,
  onNavigateProfile,
  onNavigateAdmin,
  onOpenMessages,
  onSearchSubmit
}: ProductDetailPageProps) {
  const { user: currentUser, isAuthenticated, openAuthModal } = useAuth();
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const [reviewsData, setReviewsData] = useState<{ reviews: any[]; averageRating: number; totalCount: number }>({
    reviews: [],
    averageRating: 0,
    totalCount: 0
  });
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const { data: product, isLoading, isError } = useProductDetails(productId);
  const { data: wishlist = [] } = useWishlist(isAuthenticated);
  const toggleWishlistMutation = useToggleWishlist();

  const isWishlisted = wishlist.some((p: any) => p.id === productId);

  useEffect(() => {
    const sellerId = product?.seller?.id || product?.sellerId;
    if (!sellerId) return;
    api
      .get(`/reviews/${sellerId}`)
      .then((res) => {
        if (res.data) {
          setReviewsData({
            reviews: res.data.reviews || [],
            averageRating: res.data.averageRating || 0,
            totalCount: res.data.totalCount || 0
          });
        }
      })
      .catch(() => {});
  }, [product?.seller?.id, product?.sellerId]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      openAuthModal();
      return;
    }
    const sellerId = product?.seller?.id || product?.sellerId;
    if (!sellerId) return;

    setReviewError('');
    setIsSubmittingReview(true);
    try {
      const { data } = await api.post('/reviews', {
        revieweeId: sellerId,
        rating: reviewRating,
        comment: reviewComment
      });
      if (data.review) {
        setReviewsData((prev) => ({
          reviews: [data.review, ...prev.reviews],
          totalCount: prev.totalCount + 1,
          averageRating: Number(
            (
              (prev.averageRating * prev.totalCount + reviewRating) /
              (prev.totalCount + 1)
            ).toFixed(1)
          )
        }));
        setReviewComment('');
      }
    } catch (err: any) {
      setReviewError(err.response?.data?.message || 'Could not submit review.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const navProps = {
    onNavigateHome,
    onNavigateMarketplace,
    onOpenCreateListing: () => (onNavigateSell ? onNavigateSell() : openAuthModal()),
    onNavigateWishlist,
    onNavigateProfile,
    onNavigateAdmin,
    onOpenMessages,
    onSearchSubmit
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0C0D10] text-[#FAFAF9] flex flex-col">
        <Navbar {...navProps} />
        <div className="max-w-7xl mx-auto px-4 py-20 text-center animate-pulse space-y-4">
          <div className="w-16 h-16 rounded-full bg-[#1C1E26] mx-auto" />
          <div className="h-6 w-48 bg-[#1C1E26] mx-auto rounded-md" />
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="min-h-screen bg-[#0C0D10] text-[#FAFAF9] flex flex-col">
        <Navbar {...navProps} />
        <div className="max-w-md mx-auto my-20 p-8 surface-panel rounded-xl text-center space-y-4">
          <h3 className="font-display text-xl font-bold">Product Listing Not Found</h3>
          <p className="text-xs text-[#8E95A5]">This listing may have been sold, archived, or removed by campus moderators.</p>
          <Button variant="primary" onClick={onBack} leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Back to Marketplace
          </Button>
        </div>
      </div>
    );
  }

  const formattedPrice =
    product.transactionType === 'DONATE'
      ? 'FREE'
      : `₹${product.price.toLocaleString('en-IN')}`;

  return (
    <div className="min-h-screen bg-[#0C0D10] text-[#FAFAF9] flex flex-col font-sans selection:bg-[#D4FF00] selection:text-[#0C0D10]">
      <Navbar {...navProps} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-8">
        {/* Back Navigation Bar */}
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#8E95A5] hover:text-[#D4FF00] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Marketplace
          </button>

          <div className="flex items-center gap-4">
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 text-xs text-[#8E95A5] hover:text-[#FAFAF9] font-semibold"
            >
              {copiedShare ? <CheckCircle2 className="w-3.5 h-3.5 text-[#D4FF00]" /> : <Share2 className="w-3.5 h-3.5" />}
              {copiedShare ? 'Link Copied' : 'Share'}
            </button>
            <button
              onClick={() => {
                if (!currentUser) openAuthModal();
                else setIsReportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 text-xs text-[#FF4D4D] hover:underline font-semibold"
            >
              <Flag className="w-3.5 h-3.5" /> Report Listing
            </button>
          </div>
        </div>

        {/* Product Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <ProductGallery images={product.images} title={product.title} />

            {/* Seller Reviews Section */}
            <div className="surface-panel rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#FAFAF9] uppercase tracking-wider">
                  Seller Reputation & Reviews
                </h3>
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#D4FF00]">
                  <Star className="w-4 h-4 fill-[#D4FF00]" />
                  <span>{reviewsData.averageRating || 'New Seller'}</span>
                  <span className="text-[#8E95A5] font-normal">({reviewsData.totalCount} reviews)</span>
                </div>
              </div>

              {reviewsData.reviews.length > 0 ? (
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {reviewsData.reviews.map((rev) => (
                    <div key={rev.id} className="p-3 rounded-lg bg-[#1C1E26] border border-[#262934] space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Avatar name={rev.reviewer?.name} src={rev.reviewer?.avatar} size="sm" />
                          <span className="text-xs font-bold text-[#FAFAF9]">{rev.reviewer?.name || 'Student'}</span>
                        </div>
                        <span className="text-xs font-bold text-[#D4FF00]">★ {rev.rating}/5</span>
                      </div>
                      <p className="text-xs text-[#8E95A5]">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#8E95A5]">No reviews yet for this campus seller.</p>
              )}

              {currentUser && currentUser.id !== (product.seller?.id || product.sellerId) && (
                <form onSubmit={handleReviewSubmit} className="pt-3 border-t border-[#262934] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#8E95A5]">Leave a Seller Rating</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          className="p-0.5"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              star <= reviewRating ? 'text-[#D4FF00] fill-[#D4FF00]' : 'text-[#525866]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  {reviewError && <p className="text-xs text-[#FF4D4D]">{reviewError}</p>}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share your campus meetup experience..."
                      required
                      className="flex-1 surface-input rounded-lg px-3 py-2 text-xs"
                    />
                    <Button type="submit" size="sm" isLoading={isSubmittingReview}>
                      Submit
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge transactionType={product.transactionType} />
                <Badge condition={product.condition} />
                {product.category?.name && (
                  <span className="px-2.5 py-1 rounded-full bg-[#1C1E26] border border-[#262934] text-[#8E95A5] text-xs font-medium">
                    {product.category.name}
                  </span>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#FAFAF9] leading-tight">
                {product.title}
              </h1>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <span className="font-display text-3xl font-black text-[#D4FF00] tracking-tight">{formattedPrice}</span>
                  {product.rentalPrice && product.transactionType === 'RENT' && (
                    <span className="text-sm text-[#8E95A5] font-normal"> / month</span>
                  )}
                  {product.isNegotiable && (
                    <span className="ml-3 text-[10px] text-[#D4FF00] font-semibold uppercase tracking-wider bg-[#1C1E26] px-2 py-0.5 rounded border border-[#D4FF00]/30">
                      Negotiable
                    </span>
                  )}
                </div>

                <Button
                  variant={isWishlisted ? 'danger' : 'outline'}
                  size="sm"
                  leftIcon={<Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />}
                  onClick={() => {
                    if (!currentUser) openAuthModal();
                    else toggleWishlistMutation.mutate(product.id);
                  }}
                >
                  {isWishlisted ? 'Saved' : 'Wishlist'}
                </Button>
              </div>
            </div>

            {product.aiAnalysis && (
              <div className="surface-panel rounded-xl p-4 border border-[#D4FF00]/30 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#D4FF00] font-bold">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> AI Pricing & Safety Score
                  </span>
                  <span className="bg-[#1C1E26] px-2 py-0.5 rounded border border-[#262934] text-[10px]">
                    Risk Score: {product.aiAnalysis.scamScore}/100
                  </span>
                </div>
                <p className="text-xs text-[#8E95A5] leading-relaxed">
                  {product.aiAnalysis.aiSummary || 'Listing price matches campus historical averages.'}
                </p>
              </div>
            )}

            <div className="surface-panel rounded-xl p-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-[#8E95A5] font-semibold uppercase tracking-wider text-[10px]">
                <MapPin className="w-3.5 h-3.5 text-[#D4FF00]" /> On-Campus Pickup Location
              </div>
              <p className="text-sm font-semibold text-[#FAFAF9]">{product.pickupLocation || 'Main Campus'}</p>
              {product.pickupTime && <p className="text-[#8E95A5]">Preferred Hours: {product.pickupTime}</p>}
            </div>

            <div className="surface-panel rounded-xl p-5 space-y-2">
              <h3 className="text-xs font-display font-bold text-[#8E95A5] uppercase tracking-wider">Item Description</h3>
              <p className="text-sm text-[#FAFAF9]/90 whitespace-pre-line leading-relaxed">{product.description}</p>
            </div>

            <SellerCard
              seller={product.seller}
              onContactSeller={() => {
                if (!currentUser) openAuthModal(() => setIsChatOpen(true));
                else setIsChatOpen(true);
              }}
            />
          </div>
        </div>
      </main>

      <Footer />

      <ReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        productId={product.id}
        productTitle={product.title}
      />

      <ChatDrawer
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        currentUser={currentUser}
        recipientUser={product.seller}
        productContext={{
          title: product.title,
          price: product.price,
          image: product.images?.[0]?.url
        }}
      />
    </div>
  );
}

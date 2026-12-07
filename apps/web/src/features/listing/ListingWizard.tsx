import React, { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { StepPhotos } from './StepPhotos';
import { StepBasicDetails } from './StepBasicDetails';
import { StepTransactionPricing } from './StepTransactionPricing';
import { StepCampusDetails } from './StepCampusDetails';
import { StepReviewPreview } from './StepReviewPreview';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { useAuth } from '../../context/AuthContext';
import { useCategories } from '../../hooks/useMarketplace';
import { api } from '../../lib/api';
import { ArrowLeft, Save, AlertCircle } from 'lucide-react';

export interface ListingWizardProps {
  onSuccess: () => void;
  onCancel: () => void;
  onNavigateHome?: () => void;
  onNavigateMarketplace?: () => void;
  onNavigateWishlist?: () => void;
  onNavigateProfile?: () => void;
  onNavigateAdmin?: () => void;
  onOpenMessages?: () => void;
  onSearchSubmit?: (query: string) => void;
}

export function ListingWizard({
  onSuccess,
  onCancel,
  onNavigateHome,
  onNavigateMarketplace,
  onNavigateWishlist,
  onNavigateProfile,
  onNavigateAdmin,
  onOpenMessages,
  onSearchSubmit
}: ListingWizardProps) {
  const { user: currentUser, openAuthModal } = useAuth();
  const queryClient = useQueryClient();

  const [step, setStep] = useState(1);
  const [isPublishing, setIsPublishing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const { data: categories = [] } = useCategories();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    categorySlug: 'books',
    condition: 'LIKE_NEW',
    transactionType: 'SELL',
    price: 0,
    rentalPrice: undefined as number | undefined,
    isNegotiable: true,
    pickupLocation: 'Hostel Block 3 Courtyard',
    pickupTime: 'Weekdays 5 PM - 8 PM',
    images: [] as string[],
    tags: ['campus', 'verified']
  });

  // Restore autosaved draft on initial mount
  useEffect(() => {
    const savedDraft = localStorage.getItem('campusmart_draft_listing');
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        if (parsed.title || parsed.images?.length > 0) {
          setFormData(parsed);
        }
      } catch (err) {
        console.error('Failed to parse saved draft:', err);
      }
    }
  }, []);

  // Autosave draft on form change
  useEffect(() => {
    localStorage.setItem('campusmart_draft_listing', JSON.stringify(formData));
  }, [formData]);

  const handlePublish = async () => {
    if (!currentUser) {
      openAuthModal();
      return;
    }

    setErrorMessage('');
    setIsPublishing(true);

    try {
      const { data } = await api.post('/products', {
        title: formData.title,
        description: formData.description,
        price: formData.price,
        rentalPrice: formData.rentalPrice,
        condition: formData.condition,
        category: formData.categorySlug,
        transactionType: formData.transactionType,
        images: formData.images,
        pickupLocation: formData.pickupLocation,
        pickupTime: formData.pickupTime,
        isNegotiable: formData.isNegotiable,
        tags: formData.tags
      });

      if (data.success) {
        localStorage.removeItem('campusmart_draft_listing');
        queryClient.invalidateQueries({ queryKey: ['products'] });
        queryClient.invalidateQueries({ queryKey: ['my-products'] });
        onSuccess();
      }
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to publish product listing.');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0C0D10] text-[#FAFAF9] flex flex-col font-sans selection:bg-[#D4FF00] selection:text-[#0C0D10]">
      <Navbar
        activeView="SELL"
        onNavigateHome={onNavigateHome}
        onNavigateMarketplace={onNavigateMarketplace || onCancel}
        onNavigateWishlist={onNavigateWishlist}
        onNavigateProfile={onNavigateProfile}
        onNavigateAdmin={onNavigateAdmin}
        onOpenMessages={onOpenMessages}
        onSearchSubmit={onSearchSubmit}
      />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-6">
        {/* Progress Header */}
        <div className="flex items-center justify-between surface-panel rounded-xl p-5">
          <div className="flex items-center gap-3">
            <button
              onClick={onCancel}
              className="p-2 rounded-lg text-[#8E95A5] hover:text-[#FAFAF9] hover:bg-[#1C1E26] transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display text-lg font-extrabold text-[#FAFAF9]">Create Campus Listing</h1>
              <span className="text-xs text-[#D4FF00] font-semibold">Step {step} of 5</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-[#D4FF00] font-semibold bg-[#1C1E26] px-3 py-1 rounded-full border border-[#262934]">
            <Save className="w-3.5 h-3.5" /> Draft Autosaved
          </div>
        </div>

        {/* Step Progress Bar */}
        <div className="w-full bg-[#14161C] h-2 rounded-full overflow-hidden border border-[#262934]">
          <div
            className="bg-[#D4FF00] h-full transition-all duration-300"
            style={{ width: `${(step / 5) * 100}%` }}
          />
        </div>

        {errorMessage && (
          <div className="p-4 rounded-xl bg-[#FF4D4D]/10 border border-[#FF4D4D]/40 text-[#FF4D4D] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Active Step Content */}
        <div className="surface-panel rounded-xl p-6">
          {step === 1 && (
            <StepPhotos
              images={formData.images}
              onChange={(images) => setFormData((prev) => ({ ...prev, images }))}
              onNext={() => setStep(2)}
              onBack={onCancel}
            />
          )}

          {step === 2 && (
            <StepBasicDetails
              formData={formData}
              onChange={(updated) => setFormData(updated)}
              categories={categories}
              onNext={() => setStep(3)}
              onBack={() => setStep(1)}
            />
          )}

          {step === 3 && (
            <StepTransactionPricing
              formData={formData}
              onChange={(updated) => setFormData(updated)}
              onNext={() => setStep(4)}
              onBack={() => setStep(2)}
            />
          )}

          {step === 4 && (
            <StepCampusDetails
              formData={formData}
              userCollege={currentUser?.college}
              onChange={(updated) => setFormData(updated)}
              onNext={() => setStep(5)}
              onBack={() => setStep(3)}
            />
          )}

          {step === 5 && (
            <StepReviewPreview
              formData={formData}
              currentUser={currentUser}
              onPublish={handlePublish}
              onBack={() => setStep(4)}
              isPublishing={isPublishing}
            />
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

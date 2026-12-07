import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { useMyProducts, useUpdateProductStatus, useDeleteProduct } from '../hooks/useMarketplace';
import { api } from '../lib/api';
import {
  ArrowLeft,
  ShieldCheck,
  GraduationCap,
  Package,
  Trash2,
  CheckCircle2,
  Plus,
  Save
} from 'lucide-react';

export interface ProfilePageProps {
  onSelectProduct: (productId: string) => void;
  onNavigateMarketplace: () => void;
  onNavigateSell: () => void;
  onNavigateWishlist?: () => void;
  onNavigateAdmin?: () => void;
  onOpenMessages?: () => void;
}

export function ProfilePage({
  onSelectProduct,
  onNavigateMarketplace,
  onNavigateSell,
  onNavigateWishlist,
  onNavigateAdmin,
  onOpenMessages
}: ProfilePageProps) {
  const { user, setAuthSession, openAuthModal } = useAuth();
  const { data: myProducts = [], isLoading } = useMyProducts(Boolean(user));
  const updateStatusMutation = useUpdateProductStatus();
  const deleteProductMutation = useDeleteProduct();

  const [name, setName] = useState(user?.name || '');
  const [branch, setBranch] = useState(user?.branch || '');
  const [year, setYear] = useState(user?.year ? String(user.year) : '3');
  const [bio, setBio] = useState(user?.bio || '');
  const [isSaving, setIsSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setBranch(user.branch || '');
      setYear(user.year ? String(user.year) : '3');
      setBio(user.bio || '');
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSaving(true);
    setSavedToast(false);

    try {
      const { data } = await api.patch('/users/me', {
        name,
        branch,
        year: parseInt(year, 10) || 1,
        bio
      });
      if (data.user) {
        setAuthSession({ ...user, ...data.user });
        setSavedToast(true);
        setTimeout(() => setSavedToast(false), 2500);
      }
    } catch (err) {
      console.error('Profile update failed:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0C0D10] text-[#FAFAF9] flex flex-col font-sans">
      <Navbar
        activeView="PROFILE"
        onNavigateMarketplace={onNavigateMarketplace}
        onOpenCreateListing={onNavigateSell}
        onNavigateWishlist={onNavigateWishlist}
        onNavigateAdmin={onNavigateAdmin}
        onOpenMessages={onOpenMessages}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-8">
        <div className="flex items-center justify-between">
          <button
            onClick={onNavigateMarketplace}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#8E95A5] hover:text-[#D4FF00] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Marketplace
          </button>
        </div>

        {!user ? (
          <div className="surface-panel rounded-xl p-10 text-center max-w-md mx-auto space-y-4">
            <ShieldCheck className="w-10 h-10 text-[#D4FF00] mx-auto" />
            <h2 className="font-display text-xl font-bold">Sign in to view your profile</h2>
            <p className="text-xs text-[#8E95A5]">Access your campus listings, saved items, and account settings.</p>
            <Button onClick={() => openAuthModal()}>Sign In with University Email</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Student Profile & Settings */}
            <div className="lg:col-span-5 space-y-6">
              <div className="surface-panel rounded-xl p-6 space-y-5">
                <div className="flex items-center gap-4">
                  <Avatar name={user.name} src={user.avatar} isVerified={true} size="lg" />
                  <div>
                    <h1 className="font-display text-xl font-bold text-[#FAFAF9] flex items-center gap-1.5">
                      {user.name}
                      <ShieldCheck className="w-4 h-4 text-[#D4FF00]" />
                    </h1>
                    <p className="text-xs text-[#8E95A5]">{user.email}</p>
                    <p className="text-xs text-[#D4FF00] font-semibold flex items-center gap-1 mt-1">
                      <GraduationCap className="w-3.5 h-3.5" />
                      {user.college?.name || 'Verified Campus Member'}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSaveProfile} className="space-y-4 pt-2 border-t border-[#262934]">
                  <Input
                    label="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Branch / Major"
                      placeholder="e.g. CSE"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                    />
                    <Input
                      label="Year"
                      type="number"
                      min={1}
                      max={6}
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-display font-semibold uppercase tracking-wider text-[#8E95A5]">
                      Campus Bio
                    </label>
                    <textarea
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Share your hostel block, preferred handoff hours, or clubs..."
                      className="w-full surface-input text-xs rounded-lg p-3 placeholder:text-[#525866]"
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    isLoading={isSaving}
                    leftIcon={savedToast ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                  >
                    {savedToast ? 'Profile Saved' : 'Save Profile Changes'}
                  </Button>
                </form>
              </div>
            </div>

            {/* Right: My Campus Listings */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#FAFAF9] flex items-center gap-2">
                    <Package className="w-5 h-5 text-[#D4FF00]" /> My Listings ({myProducts.length})
                  </h2>
                  <p className="text-xs text-[#8E95A5]">Manage active items, mark items sold, or remove old posts.</p>
                </div>

                <Button size="sm" onClick={onNavigateSell} leftIcon={<Plus className="w-4 h-4" />}>
                  New Listing
                </Button>
              </div>

              {isLoading ? (
                <div className="surface-panel rounded-xl p-8 text-center text-xs text-[#8E95A5] animate-pulse">
                  Loading your listings...
                </div>
              ) : myProducts.length === 0 ? (
                <div className="surface-panel rounded-xl p-10 text-center space-y-3">
                  <Package className="w-10 h-10 text-[#525866] mx-auto" />
                  <h3 className="font-display text-base font-bold">No listings posted yet</h3>
                  <p className="text-xs text-[#8E95A5]">Sell textbooks, cycles, or hostel gear to verified students on campus.</p>
                  <Button size="sm" onClick={onNavigateSell} leftIcon={<Plus className="w-4 h-4" />}>
                    Post Your First Item
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {myProducts.map((item: any) => (
                    <div
                      key={item.id}
                      className="surface-card rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div
                        onClick={() => onSelectProduct(item.id)}
                        className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                      >
                        <img
                          src={item.images?.[0]?.url || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300'}
                          alt={item.title}
                          className="w-14 h-14 rounded-lg object-cover border border-[#262934] flex-shrink-0"
                        />
                        <div className="min-w-0">
                          <h4 className="font-display text-sm font-bold text-[#FAFAF9] truncate hover:text-[#D4FF00]">
                            {item.title}
                          </h4>
                          <div className="flex items-center gap-2 mt-1 text-xs">
                            <span className="font-bold text-[#D4FF00]">
                              {item.transactionType === 'DONATE' ? 'FREE' : `₹${item.price}`}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#1C1E26] border border-[#262934] text-[10px] font-semibold text-[#8E95A5]">
                              {item.status || 'ACTIVE'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            updateStatusMutation.mutate({
                              productId: item.id,
                              status: item.status === 'SOLD' ? 'ACTIVE' : 'SOLD'
                            })
                          }
                        >
                          {item.status === 'SOLD' ? 'Reactivate' : 'Mark Sold'}
                        </Button>
                        <button
                          onClick={() => deleteProductMutation.mutate(item.id)}
                          title="Delete Listing"
                          className="p-2 rounded-lg bg-[#1C1E26] hover:bg-[#FF4D4D]/20 border border-[#262934] text-[#8E95A5] hover:text-[#FF4D4D] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

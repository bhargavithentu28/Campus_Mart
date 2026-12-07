import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import { authService } from '../src/modules/auth/authService';
import { productService } from '../src/modules/products/productService';
import { wishlistService } from '../src/modules/wishlist/wishlistService';
import { searchService } from '../src/modules/search/searchService';
import { chatService } from '../src/modules/chat/chatService';
import { categoryService } from '../src/modules/categories/categoryService';
import { createProductSchema } from '@campusmart/validation';

async function runIntegrationTests() {
  console.log('🧪 Starting CampusMart End-to-End Integration Verification...\n');
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, name: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${name}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${name}`);
      failed++;
    }
  }

  // 1. Zod image validation supports both https URLs and data:image base64 URIs
  const validPayload = createProductSchema.safeParse({
    title: 'Casio FX-991EX Calculator',
    description: 'Original solar calculator in great condition for engineering exams.',
    price: 750,
    condition: 'LIKE_NEW',
    category: 'electronics',
    transactionType: 'SELL',
    images: ['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='],
    pickupLocation: 'Central Library Courtyard'
  });
  assert(validPayload.success === true, 'Validation Schema accepts uploaded data:image URIs');

  // 2. OTP Send & Verify Flow
  const otpRes = await authService.sendOtp('test.student@coep.ac.in');
  assert(otpRes.success && Boolean(otpRes.devCode), 'Auth Send OTP generates verification code for university domain');

  const verifyRes = await authService.verifyOtp('test.student@coep.ac.in', otpRes.devCode!, 'Test Student');
  assert(
    Boolean(verifyRes.accessToken) && Boolean(verifyRes.user?.id) && verifyRes.user?.email === 'test.student@coep.ac.in',
    'Auth Verify OTP issues access token and user profile'
  );

  // 3. Categories Fetch
  const categories = await categoryService.getCategories();
  assert(Array.isArray(categories) && categories.length > 0, 'Category Service returns campus categories');

  // 4. Product Feed + Create + Seller Listings + Ownership Guard
  const feed = await productService.getProducts({ category: 'cycles', limit: 5 });
  assert(Array.isArray(feed.products) && feed.products.length > 0, 'Product Service returns filtered cycle listings');

  const created = await productService.createProduct(verifyRes.user.id, verifyRes.user.college?.id || 'college-coep', {
    title: 'Engineering Drawing Drafter Kit',
    description: 'Complete mini-drafter with carrying case, used only for 1st semester.',
    price: 450,
    condition: 'LIKE_NEW',
    categorySlug: 'lab-equipment',
    transactionType: 'SELL',
    images: ['https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600'],
    pickupLocation: 'Main Library Courtyard'
  });
  assert(Boolean(created.id) && created.title.includes('Drafter'), 'Product Service creates new listing');

  const myListings = await productService.getProductsBySeller(verifyRes.user.id);
  assert(myListings.some((p: any) => p.id === created.id), 'Product Service getProductsBySeller includes newly created listing');

  // 5. Wishlist Toggle & Retrieve
  const toggleOn = await wishlistService.toggleWishlist(verifyRes.user.id, 'cycle-1');
  const myWish = await wishlistService.getMyWishlist(verifyRes.user.id);
  assert(toggleOn.wishlisted === true && myWish.some((p: any) => p.id === 'cycle-1'), 'Wishlist Service toggles and retrieves saved items');

  // 6. Search NL Interpretation & Saved Searches
  const nlFilters = await searchService.interpretNaturalQuery('books under 500');
  assert(nlFilters.category === 'books' && nlFilters.maxPrice === 500, 'Search NL Interpreter parses category and price ceiling');

  const savedSearch = await searchService.createSavedSearch(verifyRes.user.id, 'Cheap Books', { category: 'books', maxPrice: 500 });
  const savedList = await searchService.getSavedSearches(verifyRes.user.id);
  assert(savedList.some((s: any) => s.id === savedSearch.id), 'Search Service saves and retrieves saved searches');

  // 7. Chat Create & Send Message
  const chat = await chatService.createOrGetChat(verifyRes.user.id, 'user-1');
  const msg = await chatService.sendMessage(verifyRes.user.id, chat.id, 'Hi! Is the cycle still available?');
  const history = await chatService.getChatMessages(chat.id, verifyRes.user.id);
  assert(Boolean(msg.id) && history.some((m: any) => m.text.includes('still available')), 'Chat Service creates thread and persists messages');

  console.log(`\n==========================================`);
  console.log(`🧪 INTEGRATION RESULTS: ${passed} Passed, ${failed} Failed`);
  console.log(`==========================================\n`);

  if (failed > 0) process.exit(1);
}

runIntegrationTests();

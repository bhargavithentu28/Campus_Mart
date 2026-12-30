import { spawn } from 'child_process';
import path from 'path';
import { io as ioClient, Socket } from 'socket.io-client';

const TEST_PORT = 5099;
const BASE_URL = `http://localhost:${TEST_PORT}/api/v1`;

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request(
  endpoint: string,
  options: { method?: string; token?: string; body?: any } = {}
) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runFullE2E() {
  console.log('🚀 Spawning compiled API server on port 5099 for full HTTP + Socket.io E2E tests...\n');

  const serverPath = path.resolve(__dirname, '../dist/index.js');
  const child = spawn('node', [serverPath], {
    env: {
      ...process.env,
      PORT: String(TEST_PORT),
      NODE_ENV: 'development',
      GOOGLE_CLIENT_ID: 'test-google-client-id.apps.googleusercontent.com'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, label: string, detail?: any) {
    if (condition) {
      console.log(`  ✅ PASS: ${label}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${label}`, detail ?? '');
      failed++;
    }
  }

  try {
    // Wait for server readiness
    let ready = false;
    for (let i = 0; i < 20; i++) {
      try {
        const res = await fetch(`${BASE_URL}/health`);
        if (res.ok) {
          ready = true;
          break;
        }
      } catch {
        // retry
      }
      await sleep(300);
    }
    if (!ready) throw new Error('API server failed to start on test port.');

    // 1. Health & Public Metadata
    const health = await request('/health');
    assert(health.status === 200 && health.data.status === 'online', 'GET /health returns online');

    const colleges = await request('/auth/colleges');
    assert(colleges.status === 200 && colleges.data.colleges?.length > 0, 'GET /auth/colleges returns colleges');

    const categories = await request('/categories');
    assert(categories.status === 200 && categories.data.categories?.length > 0, 'GET /categories returns categories');

    const depts = await request('/departments/college-coep');
    assert(depts.status === 200 && depts.data.departments?.length > 0, 'GET /departments/:collegeId returns departments');

    // 2. Auth Guards & Full OTP Flow
    const unauthWishlist = await request('/wishlist');
    assert(unauthWishlist.status === 401, 'GET /wishlist rejects unauthenticated request with 401');

    const badDomain = await request('/auth/send-otp', {
      method: 'POST',
      body: { email: 'random@gmail.com' }
    });
    assert(badDomain.status === 400, 'POST /auth/send-otp rejects non-university email domain');

    const otpRes = await request('/auth/send-otp', {
      method: 'POST',
      body: { email: 'e2e.student@coep.ac.in' }
    });
    assert(otpRes.status === 200 && Boolean(otpRes.data.devCode), 'POST /auth/send-otp returns dev OTP');

    const verifyRes = await request('/auth/verify-otp', {
      method: 'POST',
      body: { email: 'e2e.student@coep.ac.in', code: otpRes.data.devCode, name: 'E2E Student' }
    });
    const token = verifyRes.data.accessToken;
    const userId = verifyRes.data.user?.id;
    assert(verifyRes.status === 200 && Boolean(token) && Boolean(userId), 'POST /auth/verify-otp issues JWT & user');

    const meRes = await request('/auth/me', { token });
    assert(meRes.status === 200 && meRes.data.user?.email === 'e2e.student@coep.ac.in', 'GET /auth/me returns authenticated user');

    const updateProfile = await request('/users/me', {
      method: 'PATCH',
      token,
      body: { name: 'E2E Updated', branch: 'CSE', year: 4, bio: 'Final year COEP' }
    });
    assert(updateProfile.status === 200 && updateProfile.data.user?.branch === 'CSE', 'PATCH /users/me updates student profile');

    // 3. RBAC Admin Guards
    const studentAdminAttempt = await request('/admin/stats', { token });
    assert(studentAdminAttempt.status === 403, 'GET /admin/stats blocks non-admin student with 403');

    const adminToken = 'mock_token_u_admin';
    const adminStats = await request('/admin/stats', { token: adminToken });
    const adminFlags = await request('/admin/feature-flags', { token: adminToken });
    const adminHealth = await request('/admin/health', { token: adminToken });
    assert(
      adminStats.status === 200 && adminFlags.status === 200 && adminHealth.status === 200,
      'Admin console endpoints (/stats, /feature-flags, /health) allow admin access'
    );

    // 4. Large Base64 Image Upload (>200KB) & Sign
    const largeBase64 = `data:image/png;base64,${'A'.repeat(220_000)}`;
    const uploadRes = await request('/upload/image', {
      method: 'POST',
      token,
      body: { imageBase64: largeBase64, filename: 'large-test.png' }
    });
    assert(uploadRes.status === 200 && uploadRes.data.url === largeBase64, 'POST /upload/image accepts >200KB base64 image payloads');

    const signRes = await request('/upload/sign', { token });
    assert(signRes.status === 200 && Boolean(signRes.data.cloudName), 'GET /upload/sign returns upload signature');

    // 5. Products Filter, AI Helpers & Full CRUD + Ownership Guard
    const filtered = await request('/products?category=cycles&sort=price_asc&limit=5');
    assert(filtered.status === 200 && filtered.data.products?.length > 0, 'GET /products filters & sorts cycles');

    const aiDesc = await request('/products/ai/generate-desc', {
      method: 'POST',
      token,
      body: { title: 'Casio FX-991EX', category: 'electronics', condition: 'LIKE_NEW' }
    });
    const aiPrice = await request('/products/ai/predict-price', {
      method: 'POST',
      token,
      body: { title: 'Casio FX-991EX', category: 'electronics', condition: 'LIKE_NEW', price: 800 }
    });
    const aiTags = await request('/products/ai/suggest-category-tags', {
      method: 'POST',
      token,
      body: { title: 'Casio FX-991EX Calculator' }
    });
    assert(
      aiDesc.status === 200 && aiPrice.status === 200 && aiTags.status === 200,
      'Product AI endpoints (description, price prediction, category/tags) respond 200'
    );

    const createdProd = await request('/products', {
      method: 'POST',
      token,
      body: {
        title: 'E2E Verified Study Lamp',
        description: 'Warm desk lamp with USB charging port for hostel study tables.',
        price: 499,
        condition: 'LIKE_NEW',
        category: 'hostel-essentials',
        transactionType: 'SELL',
        images: [largeBase64],
        pickupLocation: 'Hostel Block 3'
      }
    });
    const prodId = createdProd.data.product?.id;
    assert(createdProd.status === 201 && Boolean(prodId), 'POST /products creates listing with uploaded data URI image');

    const myListings = await request('/products/my-listings', { token });
    assert(
      myListings.status === 200 && myListings.data.products?.some((p: any) => p.id === prodId),
      'GET /products/my-listings includes newly created product'
    );

    const statusUpdate = await request(`/products/${prodId}/status`, {
      method: 'PATCH',
      token,
      body: { status: 'SOLD' }
    });
    assert(statusUpdate.status === 200 && statusUpdate.data.product?.status === 'SOLD', 'PATCH /products/:id/status marks product SOLD');

    // Ownership check from another user
    const otherDelete = await request(`/products/${prodId}`, {
      method: 'DELETE',
      token: 'mock_token_u_2'
    });
    assert(otherDelete.status === 400, 'DELETE /products/:id blocks non-owner modification');

    const ownerDelete = await request(`/products/${prodId}`, {
      method: 'DELETE',
      token
    });
    assert(ownerDelete.status === 200, 'DELETE /products/:id allows owner deletion');

    // 6. Wishlist, Reviews, Reports & Notifications
    const wishToggle = await request('/wishlist/cycle-1', { method: 'POST', token });
    const wishList = await request('/wishlist', { token });
    assert(
      wishToggle.status === 200 && wishToggle.data.wishlisted === true && wishList.data.products?.some((p: any) => p.id === 'cycle-1'),
      'Wishlist toggle and retrieval work over HTTP'
    );

    const selfReview = await request('/reviews', {
      method: 'POST',
      token,
      body: { revieweeId: userId, rating: 5, comment: 'Self review' }
    });
    assert(selfReview.status === 400, 'POST /reviews blocks self-review');

    const sellerReview = await request('/reviews', {
      method: 'POST',
      token,
      body: { revieweeId: 'user-1', rating: 5, comment: 'Smooth campus meetup!' }
    });
    const sellerReviewsGet = await request('/reviews/user-1');
    assert(
      sellerReview.status === 201 && sellerReviewsGet.status === 200 && sellerReviewsGet.data.totalCount >= 1,
      'POST /reviews and GET /reviews/:userId work cleanly'
    );

    const reportRes = await request('/reports', {
      method: 'POST',
      token,
      body: { productId: 'cycle-1', reason: 'SCAM: Test safety report' }
    });
    assert(reportRes.status === 201, 'POST /reports submits moderation report');

    const notifRes = await request('/notifications', { token });
    const notifReadAll = await request('/notifications/read-all', { method: 'PATCH', token });
    assert(notifRes.status === 200 && notifReadAll.status === 200, 'Notifications GET & mark-all-read succeed');

    // 7. Search, AI Interpret & Saved Searches CRUD
    const searchRes = await request('/search?q=cycle');
    const aiSearchRes = await request('/search/ai-interpret', {
      method: 'POST',
      body: { prompt: 'books under 500' }
    });
    const trendingRes = await request('/search/trending');
    const heatmapRes = await request('/search/heatmap');
    assert(
      searchRes.status === 200 && aiSearchRes.data.filters?.category === 'books' && trendingRes.status === 200 && heatmapRes.status === 200,
      'Search, AI interpret, trending, and heatmap endpoints work'
    );

    const savedCreate = await request('/search/saved', {
      method: 'POST',
      token,
      body: { name: 'E2E Cycles', filters: { category: 'cycles', maxPrice: 8000 } }
    });
    const savedId = savedCreate.data.saved?.id;
    const savedDel = await request(`/search/saved/${savedId}`, { method: 'DELETE', token });
    assert(savedCreate.status === 201 && savedDel.status === 200, 'Saved searches create & delete endpoints work');

    // 8. Chat REST + AI Helpers + Live Socket.io Room Messaging
    const chatCreate = await request('/chats/create', {
      method: 'POST',
      token,
      body: { recipientId: 'user-1' }
    });
    const chatId = chatCreate.data.chat?.id;
    const msgSend = await request('/chats/send', {
      method: 'POST',
      token,
      body: { chatId, text: 'Hello, can we meet at Central Library?' }
    });
    const chatSummary = await request(`/chats/ai/summary/${chatId}`, { token });
    const chatSuggest = await request(`/chats/ai/suggestions/${chatId}`, { token });
    const chatTranslate = await request('/chats/ai/translate', {
      method: 'POST',
      token,
      body: { text: 'Is it available?', targetLanguage: 'Hindi' }
    });
    assert(
      chatCreate.status === 200 &&
        msgSend.status === 201 &&
        chatSummary.status === 200 &&
        chatSuggest.status === 200 &&
        chatTranslate.status === 200,
      'Chat REST and AI helper endpoints (summary, suggestions, translate) succeed'
    );

    // Live Socket.io test between two clients
    const socketResult = await new Promise<boolean>((resolve) => {
      const s1: Socket = ioClient(`http://localhost:${TEST_PORT}`, { transports: ['websocket'] });
      const s2: Socket = ioClient(`http://localhost:${TEST_PORT}`, { transports: ['websocket'] });
      const timeout = setTimeout(() => {
        s1.disconnect();
        s2.disconnect();
        resolve(false);
      }, 4000);

      let s1Joined = false;
      let s2Joined = false;

      const maybeSend = () => {
        if (s1Joined && s2Joined) {
          s1.emit('send_message', {
            chatId,
            senderId: userId,
            text: 'Socket live ping!',
            createdAt: new Date().toISOString()
          });
        }
      };

      s2.on('message_received', (payload: any) => {
        if (payload?.text === 'Socket live ping!') {
          clearTimeout(timeout);
          s1.disconnect();
          s2.disconnect();
          resolve(true);
        }
      });

      s1.on('connect', () => {
        s1.emit('join_chat', chatId);
        s1Joined = true;
        setTimeout(maybeSend, 100);
      });

      s2.on('connect', () => {
        s2.emit('join_chat', chatId);
        s2Joined = true;
        setTimeout(maybeSend, 100);
      });
    });
    assert(socketResult, 'Socket.io real-time chat room delivers messages between connected peers');

    // 9. Google ID token verification & strict CORS guards
    const spoofedGoogle = await request('/auth/google-login', {
      method: 'POST',
      body: { email: 'victim@coep.ac.in', name: 'Victim', googleId: 'fake-sub' }
    });
    assert(spoofedGoogle.status === 400, 'POST /auth/google-login rejects spoofed identity without ID token');

    const forgedGoogleToken = await request('/auth/google-login', {
      method: 'POST',
      body: { idToken: 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.forged.signature' }
    });
    assert(forgedGoogleToken.status === 401, 'POST /auth/google-login rejects forged/unverified Google ID token');

    const untrustedCorsRes = await fetch(`${BASE_URL}/health`, {
      headers: { Origin: 'https://evil-attacker.vercel.app' }
    });
    assert(
      untrustedCorsRes.headers.get('access-control-allow-origin') === null,
      'CORS blocks untrusted *.vercel.app origins from credentialed responses'
    );

    const trustedCorsRes = await fetch(`${BASE_URL}/health`, {
      headers: { Origin: 'http://localhost:5173' }
    });
    assert(
      trustedCorsRes.headers.get('access-control-allow-origin') === 'http://localhost:5173' &&
        trustedCorsRes.headers.get('access-control-allow-credentials') === 'true',
      'CORS allows trusted origin with credentials'
    );

    // 10. Logout
    const logoutRes = await request('/auth/logout', { method: 'POST', token });
    assert(logoutRes.status === 200, 'POST /auth/logout succeeds');

    console.log(`\n==========================================`);
    console.log(`🧪 FULL E2E RESULTS: ${passed} Passed, ${failed} Failed`);
    console.log(`==========================================\n`);

    if (failed > 0) process.exitCode = 1;
  } finally {
    child.kill('SIGTERM');
  }
}

runFullE2E().catch((err) => {
  console.error('❌ E2E Suite Fatal Error:', err);
  process.exit(1);
});

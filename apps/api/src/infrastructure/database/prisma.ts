import { PrismaClient } from '@prisma/client';
import { isDemoMode } from '../../config/env';

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

/**
 * Create a lightweight no-op Prisma proxy in DEMO_MODE so PrismaClient is never
 * instantiated and zero PostgreSQL connection attempts occur.
 */
function createDemoPrismaStub(): PrismaClient {
  const demoDbDisabled = () =>
    Promise.reject(new Error('DEMO_MODE: Database operations are disabled without PostgreSQL.'));

  const modelDelegate = new Proxy(
    {},
    {
      get() {
        return demoDbDisabled;
      }
    }
  );

  const clientProxy = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === '$connect' || prop === '$disconnect') {
          return () => Promise.resolve();
        }
        if (prop === '$on' || prop === '$use') {
          return () => undefined;
        }
        if (prop === '$extends') {
          return () => clientProxy;
        }
        if (typeof prop === 'string' && prop.startsWith('$')) {
          return demoDbDisabled;
        }
        return modelDelegate;
      }
    }
  );

  return clientProxy as PrismaClient;
}

export const prisma: PrismaClient = isDemoMode()
  ? createDemoPrismaStub()
  : globalThis.prisma ||
    new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error']
    });

// Reuse single PrismaClient across warm invocations in both dev and production (Fluid Compute)
if (!isDemoMode()) {
  globalThis.prisma = prisma;
}

import { toNextJsHandler } from 'better-auth/next-js';
import { auth } from '@/lib/auth/auth';

// Rotas internas do Better Auth (/api/auth/...)
export const { GET, POST } = toNextJsHandler(auth);

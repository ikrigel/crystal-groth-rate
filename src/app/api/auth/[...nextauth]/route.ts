/**
 * Auth.js HTTP handler. Serves sign-in, the Google callback, sign-out and
 * session endpoints under `/api/auth/*`.
 */
import { handlers } from '@/auth';

export const { GET, POST } = handlers;

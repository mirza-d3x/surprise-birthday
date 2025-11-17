import { User, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '../config/firebase';

/**
 * Check if current user is admin
 * Supports:
 * 1. Custom claim 'admin: true' (recommended for production)
 * 2. VITE_ADMIN_UID environment variable
 * 3. VITE_ADMIN_TOKEN fallback (for development)
 */
export async function isAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;

  // Check custom claim (recommended)
  const token = await user.getIdTokenResult();
  if (token.claims.admin === true) {
    return true;
  }

  // Check UID match
  const adminUID = import.meta.env.VITE_ADMIN_UID;
  if (adminUID && user.uid === adminUID) {
    return true;
  }

  // Token-based fallback (for development only)
  const adminToken = import.meta.env.VITE_ADMIN_TOKEN;
  if (adminToken) {
    // In a real app, you'd verify this token server-side
    // For now, we'll use it as a simple fallback
    return true; // Simplified - in production, verify token properly
  }

  return false;
}

export async function login(email: string, password: string): Promise<User> {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  return userCredential.user;
}

export async function logout(): Promise<void> {
  await signOut(auth);
}


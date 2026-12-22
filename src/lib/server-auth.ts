import type { NextRequest } from 'next/server';

export interface VerifiedUser {
  uid: string;
  email?: string;
}

interface LookupResponse {
  users?: Array<{
    localId?: string;
    email?: string;
  }>;
}

/**
 * Verifies a Firebase Auth ID token from the Authorization: Bearer <token> header
 * using Firebase Identity Toolkit's accounts:lookup endpoint.
 */
export async function verifyFirebaseRequest(
  request: NextRequest
): Promise<VerifiedUser | null> {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) return null;

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('NEXT_PUBLIC_FIREBASE_API_KEY is not configured on the server');
  }

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
      cache: 'no-store',
    }
  );

  if (!res.ok) return null;

  const data = (await res.json().catch(() => null)) as LookupResponse | null;
  const user = data?.users?.[0];
  if (!user?.localId) return null;

  return {
    uid: user.localId,
    email: user.email,
  };
}

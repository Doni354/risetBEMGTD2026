import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { verifyFirebaseUser, getTokenFromRequest } from '@/lib/firebase/verify-admin';
import { LetterRequest } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * GET /api/letter-requests/my
 * Authenticated Firebase user — mengambil daftar pengajuan surat milik sendiri.
 */
export async function GET(request: NextRequest) {
  try {
    if (!adminDb) {
      return NextResponse.json({ error: 'Database not initialized' }, { status: 500 });
    }

    const token = getTokenFromRequest(request);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await verifyFirebaseUser(token);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized - Invalid token' }, { status: 401 });
    }

    const snapshot = await adminDb
      .collection('letter_requests')
      .where('userId', '==', user.uid)
      .get();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const requests: LetterRequest[] = snapshot.docs.map((doc: any) => doc.data() as LetterRequest);
    requests.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    return NextResponse.json({ requests });
  } catch (error) {
    console.error('[API] Error getting user letter requests:', error);
    return NextResponse.json({ error: 'Failed to get your letter requests' }, { status: 500 });
  }
}

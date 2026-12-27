import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import {
  verifyAdmin,
  verifyFirebaseUser,
  getTokenFromRequest,
  hasAdminPrivileges,
} from '@/lib/firebase/verify-admin';
import {
  LetterAttachment,
  LetterCompletionType,
  LetterRequest,
  LetterRequestStatus,
} from '@/lib/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type RouteParams = { params: Promise<{ id: string }> };

const VALID_STATUSES: LetterRequestStatus[] = ['pending', 'processing', 'completed', 'rejected'];
const VALID_COMPLETION_TYPES: LetterCompletionType[] = ['pickup', 'digital', 'both'];

function sanitizeResultFile(raw: unknown): LetterAttachment | null {
  if (raw === null) return null;
  if (!raw || typeof raw !== 'object') return null;

  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  const url = typeof obj.url === 'string' ? obj.url.trim() : '';
  const fileType = typeof obj.fileType === 'string' ? obj.fileType.trim() : '';

  if (!name || !url) return null;

  const file: LetterAttachment = {
    name,
    url,
    fileType,
  };
  if (typeof obj.publicId === 'string' && obj.publicId.trim()) {
    file.publicId = obj.publicId.trim();
  }
  if (typeof obj.size === 'number' && Number.isFinite(obj.size)) {
    file.size = obj.size;
  }
  return file;
}

/**
 * GET /api/letter-requests/[id]
 * Pemilik pengajuan (req.userId === user.uid) atau Admin (hasAdminPrivileges).
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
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

    const { id } = await params;
    const docSnap = await adminDb.collection('letter_requests').doc(id).get();
    if (!docSnap.exists) {
      return NextResponse.json({ error: 'Pengajuan surat tidak ditemukan' }, { status: 404 });
    }

    const letterRequest = docSnap.data() as LetterRequest;

    if (letterRequest.userId !== user.uid) {
      const admin = await verifyAdmin(token);
      if (!admin || !hasAdminPrivileges(admin)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    return NextResponse.json(letterRequest);
  } catch (error) {
    console.error('[API] Error getting letter request:', error);
    return NextResponse.json({ error: 'Failed to get letter request' }, { status: 500 });
  }
}

/**
 * PATCH /api/letter-requests/[id]
 * Admin only — memproses status, catatan admin, tipe penyelesaian, dan file hasil surat.
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    if (!adminDb) {
      return NextResponse.json({ error: 'Database not initialized' }, { status: 500 });
    }

    const token = getTokenFromRequest(request);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const admin = await verifyAdmin(token);
    if (!admin || !hasAdminPrivileges(admin)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const docRef = adminDb.collection('letter_requests').doc(id);
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      return NextResponse.json({ error: 'Pengajuan surat tidak ditemukan' }, { status: 404 });
    }

    const existing = docSnap.data() as LetterRequest;
    const data = await request.json();

    const now = Date.now();
    const updateData: Partial<LetterRequest> & {
      processedBy: string;
      processedAt: number;
      updatedAt: number;
    } = {
      processedBy: admin.id,
      processedAt: now,
      updatedAt: now,
    };

    if (data.status !== undefined) {
      if (typeof data.status !== 'string' || !VALID_STATUSES.includes(data.status as LetterRequestStatus)) {
        return NextResponse.json({ error: 'Status pengajuan tidak valid' }, { status: 400 });
      }
      updateData.status = data.status as LetterRequestStatus;
    }

    if (data.adminNote !== undefined) {
      if (typeof data.adminNote === 'string') {
        updateData.adminNote = data.adminNote.trim();
      } else if (data.adminNote === null) {
        updateData.adminNote = '';
      }
    }

    if (data.completionType !== undefined && data.completionType !== null && data.completionType !== '') {
      if (
        typeof data.completionType !== 'string' ||
        !VALID_COMPLETION_TYPES.includes(data.completionType as LetterCompletionType)
      ) {
        return NextResponse.json({ error: 'Metode penyelesaian tidak valid' }, { status: 400 });
      }
      updateData.completionType = data.completionType as LetterCompletionType;
    }

    if ('resultFile' in data && data.resultFile !== undefined) {
      updateData.resultFile = sanitizeResultFile(data.resultFile);
    }

    await docRef.update(updateData);

    const updatedRequest: LetterRequest = {
      ...existing,
      ...updateData,
    };

    return NextResponse.json({
      message: 'Pengajuan surat berhasil diperbarui',
      id,
      request: updatedRequest,
    });
  } catch (error) {
    console.error('[API] Error updating letter request:', error);
    return NextResponse.json({ error: 'Failed to update letter request' }, { status: 500 });
  }
}

/**
 * DELETE /api/letter-requests/[id]
 * Admin only — menghapus pengajuan surat.
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    if (!adminDb) {
      return NextResponse.json({ error: 'Database not initialized' }, { status: 500 });
    }

    const token = getTokenFromRequest(request);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const admin = await verifyAdmin(token);
    if (!admin || !hasAdminPrivileges(admin)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const docRef = adminDb.collection('letter_requests').doc(id);
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      return NextResponse.json({ error: 'Pengajuan surat tidak ditemukan' }, { status: 404 });
    }

    await docRef.delete();

    return NextResponse.json({ message: 'Pengajuan surat berhasil dihapus', id });
  } catch (error) {
    console.error('[API] Error deleting letter request:', error);
    return NextResponse.json({ error: 'Failed to delete letter request' }, { status: 500 });
  }
}

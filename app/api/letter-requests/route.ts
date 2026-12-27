import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import {
  verifyAdmin,
  verifyFirebaseUser,
  getTokenFromRequest,
  hasAdminPrivileges,
} from '@/lib/firebase/verify-admin';
import {
  LetterRequest,
  LetterRequestAttachment,
  LetterService,
} from '@/lib/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function generateRandomAlnum(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function sanitizeFormData(raw: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;

  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (value === undefined || value === null) continue;
    const strVal = String(value).trim();
    result[key] = strVal;
  }
  return result;
}

function sanitizeRequestAttachments(raw: unknown): LetterRequestAttachment[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => {
      const attachment: LetterRequestAttachment = {
        fieldId: typeof item.fieldId === 'string' ? item.fieldId.trim() : '',
        label: typeof item.label === 'string' ? item.label.trim() : '',
        name: typeof item.name === 'string' ? item.name.trim() : '',
        url: typeof item.url === 'string' ? item.url.trim() : '',
        fileType: typeof item.fileType === 'string' ? item.fileType.trim() : '',
      };
      if (typeof item.publicId === 'string' && item.publicId.trim()) {
        attachment.publicId = item.publicId.trim();
      }
      if (typeof item.size === 'number' && Number.isFinite(item.size)) {
        attachment.size = item.size;
      }
      return attachment;
    })
    .filter((a) => a.fieldId.length > 0 && a.url.length > 0);
}

/**
 * GET /api/letter-requests
 * Admin only — daftar seluruh pengajuan surat dengan filter opsional ?status= & ?serviceId=.
 */
export async function GET(request: NextRequest) {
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

    const statusFilter = request.nextUrl.searchParams.get('status')?.trim();
    const serviceIdFilter = request.nextUrl.searchParams.get('serviceId')?.trim();

    const snapshot = await adminDb.collection('letter_requests').get();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let requests: LetterRequest[] = snapshot.docs.map((doc: any) => doc.data() as LetterRequest);

    if (statusFilter) {
      requests = requests.filter((r) => r.status === statusFilter);
    }

    if (serviceIdFilter) {
      requests = requests.filter((r) => r.serviceId === serviceIdFilter);
    }

    requests.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    return NextResponse.json({ requests });
  } catch (error) {
    console.error('[API] Error getting letter requests:', error);
    return NextResponse.json({ error: 'Failed to get letter requests' }, { status: 500 });
  }
}

/**
 * POST /api/letter-requests
 * Authenticated Firebase user — mengajukan permohonan surat online.
 */
export async function POST(request: NextRequest) {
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

    const data = await request.json();

    const serviceId = typeof data.serviceId === 'string' ? data.serviceId.trim() : '';
    const applicantName = typeof data.applicantName === 'string' ? data.applicantName.trim() : '';
    const applicantNik = typeof data.applicantNik === 'string' ? data.applicantNik.trim() : '';
    const applicantPhone = typeof data.applicantPhone === 'string' ? data.applicantPhone.trim() : '';
    const applicantAddress =
      typeof data.applicantAddress === 'string' ? data.applicantAddress.trim() : '';

    if (!serviceId || !applicantName || !applicantNik || !applicantPhone || !applicantAddress) {
      return NextResponse.json(
        { error: 'Data pemohon wajib dilengkapi (layanan, nama, NIK, nomor HP, dan alamat)' },
        { status: 400 }
      );
    }

    const serviceSnap = await adminDb.collection('letter_services').doc(serviceId).get();
    if (!serviceSnap.exists) {
      return NextResponse.json({ error: 'Layanan surat tidak ditemukan' }, { status: 404 });
    }

    const service = serviceSnap.data() as LetterService;
    if (!service.isActive) {
      return NextResponse.json({ error: 'Layanan surat sedang tidak aktif' }, { status: 404 });
    }

    if (!service.allowOnlineRequest) {
      return NextResponse.json(
        { error: 'Layanan ini tidak menerima pengajuan secara online' },
        { status: 400 }
      );
    }

    const cleanFormData = sanitizeFormData(data.formData);
    const cleanAttachments = sanitizeRequestAttachments(data.attachments);

    // Validate required custom form fields defined on the service
    const formFields = Array.isArray(service.formFields) ? service.formFields : [];
    for (const field of formFields) {
      if (!field.required) continue;

      if (field.type === 'file') {
        const hasFile = cleanAttachments.some(
          (att) => att.fieldId === field.id && att.url.trim().length > 0
        );
        if (!hasFile) {
          return NextResponse.json(
            { error: `Lampiran wajib "${field.label}" belum diunggah` },
            { status: 400 }
          );
        }
      } else {
        const value = cleanFormData[field.id];
        if (!value || value.trim().length === 0) {
          return NextResponse.json(
            { error: `Kolom wajib "${field.label}" belum diisi` },
            { status: 400 }
          );
        }
      }
    }

    const now = Date.now();
    const id = `letter_req_${now}`;
    const trackingCode = `SRT-${new Date(now).getFullYear()}-${generateRandomAlnum(4)}`;

    const letterRequest: LetterRequest = {
      id,
      trackingCode,
      serviceId: service.id,
      serviceTitle: service.title,
      serviceCategory: service.category,
      userId: user.uid,
      userEmail: user.email,
      userName: user.displayName,
      ...(user.photoURL ? { userPhotoURL: user.photoURL } : {}),
      applicantName,
      applicantNik,
      applicantPhone,
      applicantAddress,
      formData: cleanFormData,
      attachments: cleanAttachments,
      status: 'pending',
      resultFile: null,
      createdAt: now,
      updatedAt: now,
    };

    await adminDb.collection('letter_requests').doc(id).set(letterRequest);

    return NextResponse.json(
      {
        message: 'Pengajuan surat berhasil dikirim',
        id,
        trackingCode,
        request: letterRequest,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[API] Error creating letter request:', error);
    return NextResponse.json({ error: 'Failed to create letter request' }, { status: 500 });
  }
}

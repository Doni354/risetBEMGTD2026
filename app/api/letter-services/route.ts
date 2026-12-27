import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { adminDb } from '@/lib/firebase/admin';
import { verifyAdmin, getTokenFromRequest, hasAdminPrivileges } from '@/lib/firebase/verify-admin';
import {
  LetterAttachment,
  LetterCategory,
  LetterFieldType,
  LetterFormField,
  LetterService,
  LetterStep,
} from '@/lib/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const LETTER_CATEGORIES: LetterCategory[] = [
  'Kependudukan',
  'Sosial',
  'Usaha',
  'Pertanahan',
  'Nikah & Keluarga',
  'Umum',
  'Lainnya',
];

const LETTER_FIELD_TYPES: LetterFieldType[] = [
  'text',
  'textarea',
  'number',
  'date',
  'select',
  'file',
];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sanitizeRequirements(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim());
}

function sanitizeSteps(raw: unknown): LetterStep[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => ({
      title: typeof item.title === 'string' ? item.title.trim() : '',
      description: typeof item.description === 'string' ? item.description.trim() : '',
    }))
    .filter((step) => step.title.length > 0 || step.description.length > 0);
}

function sanitizeTemplates(raw: unknown): LetterAttachment[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => {
      const attachment: LetterAttachment = {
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
    .filter((t) => t.name.length > 0 && t.url.length > 0);
}

function sanitizeFormFields(raw: unknown): LetterFormField[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item, idx) => {
      const label = typeof item.label === 'string' ? item.label.trim() : '';
      const rawId = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `field_${idx + 1}`;
      const rawType = typeof item.type === 'string' ? item.type : 'text';
      const type: LetterFieldType = LETTER_FIELD_TYPES.includes(rawType as LetterFieldType)
        ? (rawType as LetterFieldType)
        : 'text';

      const field: LetterFormField = {
        id: rawId,
        label,
        type,
        required: Boolean(item.required),
      };

      if (typeof item.placeholder === 'string' && item.placeholder.trim()) {
        field.placeholder = item.placeholder.trim();
      }
      if (typeof item.helperText === 'string' && item.helperText.trim()) {
        field.helperText = item.helperText.trim();
      }
      if (Array.isArray(item.options)) {
        const cleanOptions = item.options
          .filter((opt): opt is string => typeof opt === 'string' && opt.trim().length > 0)
          .map((opt) => opt.trim());
        if (cleanOptions.length > 0) {
          field.options = cleanOptions;
        }
      }
      return field;
    })
    .filter((f) => f.label.length > 0);
}

/**
 * GET /api/letter-services
 * Public: hanya layanan aktif (isActive === true).
 * Admin (dengan token valid & hasAdminPrivileges): semua layanan.
 */
export async function GET(request: NextRequest) {
  try {
    if (!adminDb) {
      return NextResponse.json({ error: 'Database not initialized' }, { status: 500 });
    }

    const token = getTokenFromRequest(request);
    let isAdmin = false;
    if (token) {
      const admin = await verifyAdmin(token);
      if (admin && hasAdminPrivileges(admin)) {
        isAdmin = true;
      }
    }

    const snapshot = await adminDb.collection('letter_services').get();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let services: LetterService[] = snapshot.docs.map((doc: any) => doc.data() as LetterService);

    services.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    if (!isAdmin) {
      services = services.filter((s) => s.isActive === true);
    }

    return NextResponse.json({ services });
  } catch (error) {
    console.error('[API] Error getting letter services:', error);
    return NextResponse.json({ error: 'Failed to get letter services' }, { status: 500 });
  }
}

/**
 * POST /api/letter-services
 * Admin only — membuat layanan surat baru.
 */
export async function POST(request: NextRequest) {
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

    const data = await request.json();

    const title = typeof data.title === 'string' ? data.title.trim() : '';
    const category = typeof data.category === 'string' ? data.category.trim() : '';
    const description = typeof data.description === 'string' ? data.description.trim() : '';

    if (!title || !category || !description) {
      return NextResponse.json(
        { error: 'Judul, kategori, dan deskripsi wajib diisi' },
        { status: 400 }
      );
    }

    if (!LETTER_CATEGORIES.includes(category as LetterCategory)) {
      return NextResponse.json({ error: 'Kategori layanan tidak valid' }, { status: 400 });
    }

    const now = Date.now();
    const id = `letter_svc_${now}`;
    const generatedSlug = slugify(title) || id;

    const service: LetterService = {
      id,
      title,
      slug: generatedSlug,
      category: category as LetterCategory,
      description,
      estimatedTime:
        typeof data.estimatedTime === 'string' && data.estimatedTime.trim()
          ? data.estimatedTime.trim()
          : '1-2 Hari Kerja',
      fee: typeof data.fee === 'string' && data.fee.trim() ? data.fee.trim() : 'Gratis',
      requirements: sanitizeRequirements(data.requirements),
      steps: sanitizeSteps(data.steps),
      templates: sanitizeTemplates(data.templates),
      formFields: sanitizeFormFields(data.formFields),
      allowOnlineRequest:
        typeof data.allowOnlineRequest === 'boolean' ? data.allowOnlineRequest : true,
      isActive: typeof data.isActive === 'boolean' ? data.isActive : true,
      createdBy: admin.id,
      createdAt: now,
      updatedAt: now,
    };

    await adminDb.collection('letter_services').doc(id).set(service);

    revalidatePath('/');
    revalidatePath('/surat');

    return NextResponse.json(
      { message: 'Layanan surat berhasil dibuat', id, service },
      { status: 201 }
    );
  } catch (error) {
    console.error('[API] Error creating letter service:', error);
    return NextResponse.json({ error: 'Failed to create letter service' }, { status: 500 });
  }
}

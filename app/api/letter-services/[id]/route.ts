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

type RouteParams = { params: Promise<{ id: string }> };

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
 * GET /api/letter-services/[id]
 * Public: hanya jika isActive === true. Admin: bisa lihat meskipun nonaktif.
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    if (!adminDb) {
      return NextResponse.json({ error: 'Database not initialized' }, { status: 500 });
    }

    const { id } = await params;

    const token = getTokenFromRequest(request);
    let isAdmin = false;
    if (token) {
      const admin = await verifyAdmin(token);
      if (admin && hasAdminPrivileges(admin)) {
        isAdmin = true;
      }
    }

    const docSnap = await adminDb.collection('letter_services').doc(id).get();
    if (!docSnap.exists) {
      return NextResponse.json({ error: 'Layanan surat tidak ditemukan' }, { status: 404 });
    }

    const service = docSnap.data() as LetterService;
    if (!service.isActive && !isAdmin) {
      return NextResponse.json({ error: 'Layanan surat tidak tersedia' }, { status: 404 });
    }

    return NextResponse.json(service);
  } catch (error) {
    console.error('[API] Error getting letter service:', error);
    return NextResponse.json({ error: 'Failed to get letter service' }, { status: 500 });
  }
}

/**
 * PATCH /api/letter-services/[id]
 * Admin only — memperbarui data layanan surat.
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
    const docRef = adminDb.collection('letter_services').doc(id);
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      return NextResponse.json({ error: 'Layanan surat tidak ditemukan' }, { status: 404 });
    }

    const existing = docSnap.data() as LetterService;
    const data = await request.json();

    const updateData: Partial<LetterService> & { updatedAt: number } = {
      updatedAt: Date.now(),
    };

    if (typeof data.title === 'string') {
      const trimmedTitle = data.title.trim();
      if (!trimmedTitle) {
        return NextResponse.json({ error: 'Judul tidak boleh kosong' }, { status: 400 });
      }
      updateData.title = trimmedTitle;
      if (typeof data.slug !== 'string') {
        updateData.slug = slugify(trimmedTitle) || existing.slug || id;
      }
    }

    if (typeof data.slug === 'string' && data.slug.trim()) {
      updateData.slug = slugify(data.slug) || existing.slug || id;
    }

    if (typeof data.category === 'string') {
      const trimmedCategory = data.category.trim();
      if (!LETTER_CATEGORIES.includes(trimmedCategory as LetterCategory)) {
        return NextResponse.json({ error: 'Kategori layanan tidak valid' }, { status: 400 });
      }
      updateData.category = trimmedCategory as LetterCategory;
    }

    if (typeof data.description === 'string') {
      const trimmedDesc = data.description.trim();
      if (!trimmedDesc) {
        return NextResponse.json({ error: 'Deskripsi tidak boleh kosong' }, { status: 400 });
      }
      updateData.description = trimmedDesc;
    }

    if (typeof data.estimatedTime === 'string') {
      updateData.estimatedTime = data.estimatedTime.trim() || '1-2 Hari Kerja';
    }

    if (typeof data.fee === 'string') {
      updateData.fee = data.fee.trim() || 'Gratis';
    }

    if ('requirements' in data && data.requirements !== undefined) {
      updateData.requirements = sanitizeRequirements(data.requirements);
    }

    if ('steps' in data && data.steps !== undefined) {
      updateData.steps = sanitizeSteps(data.steps);
    }

    if ('templates' in data && data.templates !== undefined) {
      updateData.templates = sanitizeTemplates(data.templates);
    }

    if ('formFields' in data && data.formFields !== undefined) {
      updateData.formFields = sanitizeFormFields(data.formFields);
    }

    if (typeof data.allowOnlineRequest === 'boolean') {
      updateData.allowOnlineRequest = data.allowOnlineRequest;
    }

    if (typeof data.isActive === 'boolean') {
      updateData.isActive = data.isActive;
    }

    await docRef.update(updateData);

    const updatedService: LetterService = {
      ...existing,
      ...updateData,
    };

    revalidatePath('/');
    revalidatePath('/surat');
    revalidatePath(`/surat/${id}`);

    return NextResponse.json({
      message: 'Layanan surat berhasil diperbarui',
      id,
      service: updatedService,
    });
  } catch (error) {
    console.error('[API] Error updating letter service:', error);
    return NextResponse.json({ error: 'Failed to update letter service' }, { status: 500 });
  }
}

/**
 * DELETE /api/letter-services/[id]
 * Admin only — menghapus layanan surat.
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
    const docRef = adminDb.collection('letter_services').doc(id);
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      return NextResponse.json({ error: 'Layanan surat tidak ditemukan' }, { status: 404 });
    }

    await docRef.delete();

    revalidatePath('/');
    revalidatePath('/surat');
    revalidatePath(`/surat/${id}`);

    return NextResponse.json({ message: 'Layanan surat berhasil dihapus', id });
  } catch (error) {
    console.error('[API] Error deleting letter service:', error);
    return NextResponse.json({ error: 'Failed to delete letter service' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import {
  verifyAdmin,
  verifyFirebaseUser,
  getTokenFromRequest,
  hasAdminPrivileges,
} from '@/lib/firebase/verify-admin';
import { v2 as cloudinary } from 'cloudinary';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const ALLOWED_PURPOSES = ['template', 'attachment', 'result'] as const;
type UploadPurpose = (typeof ALLOWED_PURPOSES)[number];

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/jpg',
]);

const ALLOWED_EXTENSIONS = new Set(['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'webp']);
const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

const MIME_TO_EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

function getFileExtension(filename: string): string {
  const baseName = filename.split(/[\\/]/).pop() || '';
  const lastDot = baseName.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === baseName.length - 1) return '';
  return baseName.slice(lastDot + 1).toLowerCase();
}

function sanitizeFilenameWithExt(filename: string, fallbackExt: string): string {
  const rawBase = filename.split(/[\\/]/).pop() || 'dokumen';
  const lastDot = rawBase.lastIndexOf('.');
  const namePart = lastDot > 0 ? rawBase.slice(0, lastDot) : rawBase;
  const extPart = lastDot > 0 ? rawBase.slice(lastDot + 1).toLowerCase() : fallbackExt;
  const finalExt = ALLOWED_EXTENSIONS.has(extPart) ? extPart : fallbackExt;

  const safeBase = namePart
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || 'dokumen';

  return finalExt ? `${safeBase}.${finalExt}` : safeBase;
}

/**
 * POST /api/upload/document
 * Upload dokumen surat (PDF, DOC, DOCX, JPG, PNG, WEBP) max 10MB ke Cloudinary.
 * Body: multipart/form-data dengan field "file" dan optional "purpose" ('template' | 'attachment' | 'result', default 'attachment').
 */
export async function POST(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const rawPurpose = formData.get('purpose');
    const purposeStr = typeof rawPurpose === 'string' && rawPurpose.trim() ? rawPurpose.trim() : 'attachment';

    if (!ALLOWED_PURPOSES.includes(purposeStr as UploadPurpose)) {
      return NextResponse.json(
        { error: 'Invalid purpose. Allowed: template, attachment, result' },
        { status: 400 }
      );
    }
    const purpose = purposeStr as UploadPurpose;

    // Enforce authorization based on upload purpose
    if (purpose === 'template' || purpose === 'result') {
      const admin = await verifyAdmin(token);
      if (!admin || !hasAdminPrivileges(admin)) {
        return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
      }
    } else {
      const user = await verifyFirebaseUser(token);
      if (!user) {
        return NextResponse.json({ error: 'Unauthorized - Invalid token' }, { status: 401 });
      }
    }

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: 'File is empty' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'Ukuran file maksimal 10MB' }, { status: 400 });
    }

    const ext = getFileExtension(file.name);
    const mimeType = (file.type || '').toLowerCase();

    const hasAllowedExt = ext.length > 0 && ALLOWED_EXTENSIONS.has(ext);
    const hasAllowedMime = mimeType.length > 0 && ALLOWED_MIME_TYPES.has(mimeType);

    // Reject if extension is present and not allowed, or if neither MIME nor extension is allowed
    if ((ext.length > 0 && !hasAllowedExt) || (!hasAllowedMime && !hasAllowedExt)) {
      return NextResponse.json(
        { error: 'Format file tidak didukung. Gunakan PDF, DOC, DOCX, JPG, PNG, atau WEBP.' },
        { status: 400 }
      );
    }

    const resolvedExt = hasAllowedExt ? ext : (MIME_TO_EXT[mimeType] || '');
    const isImage = mimeType.startsWith('image/') || IMAGE_EXTENSIONS.has(resolvedExt);

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const folder = `desa-cms/letter-${purpose}s`;
    const uploadOptions: Record<string, unknown> = {
      folder,
      resource_type: isImage ? 'image' : 'raw',
    };

    if (isImage) {
      uploadOptions.transformation = [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }];
    } else {
      const safeNameWithExt = sanitizeFilenameWithExt(file.name, resolvedExt || 'pdf');
      uploadOptions.public_id = `${Date.now()}_${safeNameWithExt}`;
    }

    const result = await new Promise<{ secure_url: string; public_id: string }>(
      (resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          uploadOptions,
          (error, uploadResult) => {
            if (error || !uploadResult) {
              return reject(error || new Error('Upload failed'));
            }
            resolve(uploadResult as { secure_url: string; public_id: string });
          }
        );
        uploadStream.end(buffer);
      }
    );

    return NextResponse.json({
      url: result.secure_url,
      publicId: result.public_id,
      name: file.name,
      fileType: file.type || resolvedExt,
      size: file.size,
    });
  } catch (error) {
    console.error('[API] Error uploading document:', error);
    return NextResponse.json({ error: 'Failed to upload document' }, { status: 500 });
  }
}

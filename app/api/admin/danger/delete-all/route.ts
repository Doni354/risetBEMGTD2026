import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { adminDb } from '@/lib/firebase/admin';
import { verifyAdmin, getTokenFromRequest, isSuperAdmin, SUPER_ADMIN_EMAIL } from '@/lib/firebase/verify-admin';

const VALID_TARGETS = ['products', 'events', 'letters', 'all'] as const;
type DeleteTarget = (typeof VALID_TARGETS)[number];

const BATCH_LIMIT = 450;

async function deleteCollectionInBatches(collectionName: string): Promise<number> {
  const snapshot = await adminDb.collection(collectionName).get();
  if (snapshot.empty) return 0;

  let deletedCount = 0;
  const docs = snapshot.docs;

  for (let i = 0; i < docs.length; i += BATCH_LIMIT) {
    const batch = adminDb.batch();
    const chunk = docs.slice(i, i + BATCH_LIMIT);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    chunk.forEach((doc: any) => {
      batch.delete(doc.ref);
      deletedCount++;
    });
    await batch.commit();
  }

  return deletedCount;
}

/**
 * POST /api/admin/danger/delete-all
 * Menghapus semua data (produk, acara, layanan/pengajuan surat, atau semua data).
 * Khusus Super Admin: doni.smpn1@gmail.com
 */
export async function POST(request: NextRequest) {
  try {
    if (!adminDb) {
      return NextResponse.json({ error: 'Database not initialized' }, { status: 500 });
    }

    const token = getTokenFromRequest(request);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const admin = await verifyAdmin(token);
    if (!admin || !isSuperAdmin(admin) || admin.email.toLowerCase() !== SUPER_ADMIN_EMAIL.toLowerCase()) {
      return NextResponse.json(
        { error: 'Akses ditolak: Fitur ini hanya dapat dieksekusi oleh doni.smpn1@gmail.com' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { target, confirmation } = body as { target?: string; confirmation?: string };

    if (!target || !VALID_TARGETS.includes(target as DeleteTarget)) {
      return NextResponse.json(
        { error: 'Target penghapusan tidak valid.' },
        { status: 400 }
      );
    }

    // Safety confirmation: must match string 'HAPUS' or 'DELETE'
    if (confirmation !== 'HAPUS' && confirmation !== 'DELETE') {
      return NextResponse.json(
        { error: 'Konfirmasi tidak valid. Harap ketik "HAPUS" untuk melanjutkan.' },
        { status: 400 }
      );
    }

    let deletedProductsCount = 0;
    let deletedEventsCount = 0;
    let deletedLetterServicesCount = 0;
    let deletedLetterRequestsCount = 0;

    // 1. Delete Products if requested
    if (target === 'products' || target === 'all') {
      deletedProductsCount = await deleteCollectionInBatches('products');
    }

    // 2. Delete Events if requested
    if (target === 'events' || target === 'all') {
      deletedEventsCount = await deleteCollectionInBatches('events');
    }

    // 3. Delete Letter Services & Letter Requests if requested
    if (target === 'letters' || target === 'all') {
      deletedLetterServicesCount = await deleteCollectionInBatches('letter_services');
      deletedLetterRequestsCount = await deleteCollectionInBatches('letter_requests');
    }

    revalidatePath('/');
    revalidatePath('/products');
    revalidatePath('/events');
    revalidatePath('/surat');

    return NextResponse.json({
      success: true,
      message: 'Pembersihan data berhasil.',
      deletedProductsCount,
      deletedEventsCount,
      deletedLetterServicesCount,
      deletedLetterRequestsCount,
      target,
    });
  } catch (error) {
    console.error('[Danger API] Error deleting data:', error);
    return NextResponse.json({ error: 'Gagal melakukan pembersihan data' }, { status: 500 });
  }
}

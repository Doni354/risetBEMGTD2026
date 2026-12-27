import { Metadata } from 'next';
import Link from 'next/link';
import { adminDb } from '@/lib/firebase/admin';
import { LetterService } from '@/lib/types';
import Navbar from '@/components/navbar';
import Footer from '@/components/footer';
import LetterCatalogClient from '@/components/letter-catalog-client';
import {
  FileText,
  Smartphone,
  CheckCircle2,
  Download,
  ArrowRight,
  Clock,
  FileDown,
} from 'lucide-react';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Layanan & Pengajuan Surat Desa | Desa Dlemer',
  description:
    'Akses informasi persyaratan, panduan pengurusan, unduh format surat gratis, dan ajukan surat administrasi Desa Dlemer secara online.',
};

export default async function SuratPage() {
  let services: LetterService[] = [];

  try {
    if (adminDb) {
      const snapshot = await adminDb
        .collection('letter_services')
        .where('isActive', '==', true)
        .get();

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const fetched = snapshot.docs.map((doc: any) => ({
        id: doc.id,
        ...doc.data(),
      })) as LetterService[];

      fetched.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      services = fetched;
    }
  } catch (error) {
    console.error('Error fetching letter services:', error);
  }

  return (
    <div className="min-h-screen bg-[#FAFAF8] flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* ── Emerald Hero Section ── */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#1B4332] via-[#143427] to-[#0D2B1D] text-white py-20 px-4">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:32px_32px]" />
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#C9A84C]/15 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4 pointer-events-none" />

          <div className="max-w-6xl mx-auto relative z-10 text-center">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-full border border-white/15 text-xs font-semibold text-[#C9A84C] mb-5">
              <FileText className="w-3.5 h-3.5" />
              <span>Pelayanan Administrasi Desa Dlemer</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold text-white leading-tight tracking-tight mb-5">
              Layanan &amp; Pengajuan{' '}
              <span className="text-[#C9A84C]">Surat Desa</span>
            </h1>

            <p className="text-white/75 text-base md:text-lg max-w-2xl mx-auto leading-relaxed mb-8">
              Lihat daftar persyaratan, pelajari langkah pengurusan, unduh format
              surat siap cetak tanpa login, atau ajukan permohonan surat secara
              online langsung dari rumah.
            </p>

            {/* Feature Pills */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm text-white/90">
                <FileDown className="w-4 h-4 text-[#C9A84C]" />
                <span>Unduh Format Gratis Tanpa Login</span>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm text-white/90">
                <CheckCircle2 className="w-4 h-4 text-[#C9A84C]" />
                <span>Pengajuan Online dengan Akun Google</span>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm text-white/90">
                <Clock className="w-4 h-4 text-[#C9A84C]" />
                <span>Status Real-Time di Aplikasi Warga</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── Catalog Section ── */}
        <section className="max-w-6xl mx-auto px-4 py-12 md:py-16">
          <LetterCatalogClient services={services} />
        </section>

        {/* ── Mobile App Tracking Callout Banner ── */}
        <section className="max-w-6xl mx-auto px-4 pb-20">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1B4332] to-[#0D2B1D] p-8 md:p-12 text-white shadow-xl border border-[#1B4332]/20">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:24px_24px]" />
            <div className="absolute -right-12 -top-12 w-72 h-72 bg-[#C9A84C]/15 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#C9A84C]/20 border border-[#C9A84C]/30 text-[#C9A84C] text-xs font-bold uppercase tracking-wider mb-4">
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Pantau &amp; Unduh Surat Digital</span>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-snug mb-3">
                  Pantau Status Surat &amp; Unduh Surat Bertanda Tangan Digital di
                  Aplikasi Warga
                </h2>

                <p className="text-white/75 text-sm sm:text-base leading-relaxed">
                  Setelah mengajukan surat secara online di website ini, gunakan{' '}
                  <strong className="text-white">
                    Aplikasi Mobile Desa Dlemer
                  </strong>{' '}
                  dan masuk dengan akun Google yang sama untuk memantau progres
                  verifikasi (<span className="text-[#C9A84C]">Menunggu</span> →{' '}
                  <span className="text-[#C9A84C]">Diproses</span> →{' '}
                  <span className="text-[#C9A84C]">Selesai</span>) serta
                  mengunduh hasil surat bertanda tangan digital secara langsung.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto shrink-0">
                <Link
                  href="/app"
                  className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-[#C9A84C] text-[#1B4332] font-extrabold text-sm hover:bg-[#FFE599] transition-all duration-300 hover:scale-105 shadow-lg shadow-[#C9A84C]/20"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh Aplikasi Desa Dlemer</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

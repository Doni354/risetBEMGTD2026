import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { adminDb } from '@/lib/firebase/admin';
import { LetterService } from '@/lib/types';
import Navbar from '@/components/navbar';
import Footer from '@/components/footer';
import LetterRequestForm from '@/components/letter-request-form';
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  Banknote,
  Globe,
  Printer,
  CheckCircle2,
  ClipboardList,
  ListOrdered,
  FileDown,
  FileText,
  Building2,
  Smartphone,
} from 'lucide-react';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  try {
    const resolvedParams = await params;
    if (!adminDb) {
      return { title: 'Layanan Surat Desa | Desa Dlemer' };
    }
    const doc = await adminDb
      .collection('letter_services')
      .doc(resolvedParams.id)
      .get();
    if (!doc.exists) {
      return { title: 'Layanan Surat Tidak Ditemukan | Desa Dlemer' };
    }
    const data = doc.data() as LetterService;
    if (!data.isActive) {
      return { title: 'Layanan Surat Tidak Tersedia | Desa Dlemer' };
    }
    return {
      title: `${data.title} | Layanan Surat Desa Dlemer`,
      description:
        data.description?.slice(0, 160) ||
        'Informasi persyaratan, panduan, dan pengajuan surat Desa Dlemer.',
    };
  } catch (error) {
    console.error('Error generating letter service metadata:', error);
    return { title: 'Layanan Surat Desa | Desa Dlemer' };
  }
}

export default async function LetterServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  let service: LetterService | null = null;

  try {
    if (adminDb) {
      const doc = await adminDb
        .collection('letter_services')
        .doc(resolvedParams.id)
        .get();
      if (doc.exists) {
        service = { id: doc.id, ...doc.data() } as LetterService;
      }
    }
  } catch (error) {
    console.error('Error fetching letter service detail:', error);
  }

  if (!service || !service.isActive) {
    notFound();
  }

  const requirements = service.requirements || [];
  const steps = service.steps || [];
  const templates = service.templates || [];

  return (
    <div className="min-h-screen bg-[#FAFAF8] flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* ── Emerald Header ── */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#1B4332] via-[#143427] to-[#0D2B1D] text-white py-12 md:py-16 px-4">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:32px_32px]" />
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#C9A84C]/15 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />

          <div className="max-w-6xl mx-auto relative z-10">
            {/* Breadcrumb */}
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-2 text-xs text-white/65 mb-6"
            >
              <Link href="/" className="hover:text-white transition">
                Beranda
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-white/40" />
              <Link href="/surat" className="hover:text-white transition">
                Layanan Surat
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-white/40" />
              <span className="text-[#C9A84C] font-semibold truncate max-w-[260px] sm:max-w-md">
                {service.title}
              </span>
            </nav>

            <Link
              href="/surat"
              className="inline-flex items-center gap-2 text-white/80 hover:text-white text-sm font-medium mb-6 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke Daftar Layanan Surat
            </Link>

            {/* Category & Mode Badges */}
            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <span className="px-3.5 py-1 rounded-full bg-[#C9A84C] text-[#1B4332] text-xs font-extrabold tracking-wide uppercase">
                {service.category}
              </span>
              {service.allowOnlineRequest ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-white text-xs font-semibold border border-white/15">
                  <Globe className="w-3.5 h-3.5 text-[#C9A84C]" />
                  Pengajuan Online Tersedia
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-white text-xs font-semibold border border-white/15">
                  <Printer className="w-3.5 h-3.5 text-[#C9A84C]" />
                  Unduh Format &amp; Pengajuan Manual
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold text-white leading-tight mb-4 max-w-4xl">
              {service.title}
            </h1>

            <p className="text-white/75 text-sm sm:text-base md:text-lg leading-relaxed max-w-3xl mb-8">
              {service.description}
            </p>

            {/* Info Pills */}
            <div className="flex flex-wrap gap-3">
              <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-sm">
                <Clock className="w-4 h-4 text-[#C9A84C]" />
                <div>
                  <span className="text-white/55 text-[11px] block leading-none mb-0.5">
                    Estimasi Waktu
                  </span>
                  <span className="font-bold text-white text-xs sm:text-sm">
                    {service.estimatedTime || '1–3 Hari Kerja'}
                  </span>
                </div>
              </div>

              <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-sm">
                <Banknote className="w-4 h-4 text-[#C9A84C]" />
                <div>
                  <span className="text-white/55 text-[11px] block leading-none mb-0.5">
                    Biaya Layanan
                  </span>
                  <span className="font-bold text-white text-xs sm:text-sm">
                    {service.fee || 'Gratis'}
                  </span>
                </div>
              </div>

              <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-sm">
                {service.allowOnlineRequest ? (
                  <Globe className="w-4 h-4 text-[#C9A84C]" />
                ) : (
                  <Building2 className="w-4 h-4 text-[#C9A84C]" />
                )}
                <div>
                  <span className="text-white/55 text-[11px] block leading-none mb-0.5">
                    Mode Layanan
                  </span>
                  <span className="font-bold text-white text-xs sm:text-sm">
                    {service.allowOnlineRequest
                      ? 'Online & Balai Desa'
                      : 'Unduh Format & Balai Desa'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Main 2-Column Content ── */}
        <section className="max-w-6xl mx-auto px-4 py-10 md:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left / Main Details */}
            <div className="lg:col-span-7 space-y-8">
              {/* Format / Template Surat (Unduh & Cetak) — Prominent if available */}
              {templates.length > 0 && (
                <div className="bg-gradient-to-br from-[#1B4332]/5 via-white to-[#C9A84C]/10 rounded-3xl p-6 md:p-8 border-2 border-[#C9A84C]/35 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-[#1B4332] text-[#C9A84C] flex items-center justify-center shrink-0">
                        <FileDown className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="font-display font-bold text-gray-900 text-xl">
                          Format / Template Surat (Unduh &amp; Cetak)
                        </h2>
                        <p className="text-xs text-gray-500">
                          Unduh langsung dan cetak mandiri — tanpa perlu login
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                      Gratis · Tanpa Login
                    </span>
                  </div>

                  <p className="text-sm text-gray-600 leading-relaxed mb-5">
                    Bagi warga yang ingin mengisi formulir secara manual atau
                    mencetak berkas terlebih dahulu sebelum datang ke Balai Desa
                    Dlemer, silakan unduh format resmi berikut:
                  </p>

                  <div className="space-y-3">
                    {templates.map((template, idx) => (
                      <div
                        key={`${template.url}-${idx}`}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-gray-200/80 hover:border-[#1B4332]/30 transition shadow-xs"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[#C9A84C]/15 text-[#1B4332] flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 text-sm truncate">
                              {template.name}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                              <span className="uppercase font-semibold text-[#1B4332]">
                                {template.fileType || 'DOKUMEN'}
                              </span>
                              {template.size ? (
                                <>
                                  <span>•</span>
                                  <span>{formatFileSize(template.size)}</span>
                                </>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <a
                          href={template.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={template.name}
                          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4332] text-white font-semibold text-xs sm:text-sm hover:bg-[#2D6A4F] transition shadow-sm shrink-0"
                        >
                          <FileDown className="w-4 h-4 text-[#C9A84C]" />
                          Unduh Format
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Persyaratan Berkas */}
              <div className="bg-white rounded-3xl p-6 md:p-8 border border-gray-100 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-11 h-11 rounded-2xl bg-[#1B4332]/8 text-[#1B4332] flex items-center justify-center shrink-0">
                    <ClipboardList className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display font-bold text-gray-900 text-xl">
                      Persyaratan Berkas
                    </h2>
                    <p className="text-xs text-gray-500">
                      Siapkan dokumen berikut sebelum mengajukan permohonan
                    </p>
                  </div>
                </div>

                {requirements.length > 0 ? (
                  <ul className="space-y-3">
                    {requirements.map((req, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#FAFAF8] border border-gray-100"
                      >
                        <CheckCircle2 className="w-5 h-5 text-[#1B4332] shrink-0 mt-0.5" />
                        <span className="text-sm text-gray-700 leading-relaxed">
                          {req}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500 bg-[#FAFAF8] rounded-2xl p-4 border border-gray-100">
                    Tidak ada persyaratan berkas khusus yang tercantum untuk
                    layanan ini. Silakan bawa KTP/KK asli jika diperlukan saat
                    verifikasi.
                  </p>
                )}
              </div>

              {/* Langkah-Langkah Panduan */}
              <div className="bg-white rounded-3xl p-6 md:p-8 border border-gray-100 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-11 h-11 rounded-2xl bg-[#C9A84C]/15 text-[#1B4332] flex items-center justify-center shrink-0">
                    <ListOrdered className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display font-bold text-gray-900 text-xl">
                      Langkah-Langkah Panduan
                    </h2>
                    <p className="text-xs text-gray-500">
                      Alur pengurusan surat di Desa Dlemer
                    </p>
                  </div>
                </div>

                {steps.length > 0 ? (
                  <div className="space-y-4">
                    {steps.map((step, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-4 p-4 rounded-2xl bg-[#FAFAF8] border border-gray-100"
                      >
                        <div className="w-9 h-9 rounded-xl bg-[#1B4332] text-[#C9A84C] font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs">
                          {idx + 1}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-gray-900 text-sm sm:text-base mb-1">
                            {step.title}
                          </h3>
                          <p className="text-gray-600 text-sm leading-relaxed">
                            {step.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {[
                      {
                        title: 'Siapkan Berkas Persyaratan',
                        description:
                          'Pastikan seluruh dokumen persyaratan di atas telah disiapkan dengan lengkap dan jelas.',
                      },
                      {
                        title: service.allowOnlineRequest
                          ? 'Ajukan Secara Online atau Bawa ke Balai Desa'
                          : 'Unduh Format & Bawa ke Balai Desa Dlemer',
                        description: service.allowOnlineRequest
                          ? 'Isi formulir pengajuan online di halaman ini menggunakan akun Google Anda, atau serahkan berkas langsung ke kantor desa.'
                          : 'Unduh format surat di atas, cetak dan lengkapi datanya, lalu serahkan ke petugas pelayanan Balai Desa Dlemer.',
                      },
                      {
                        title: 'Verifikasi & Penerbitan Surat',
                        description:
                          'Petugas desa akan memverifikasi data Anda dan menerbitkan surat resmi sesuai estimasi waktu layanan.',
                      },
                    ].map((fallbackStep, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-4 p-4 rounded-2xl bg-[#FAFAF8] border border-gray-100"
                      >
                        <div className="w-9 h-9 rounded-xl bg-[#1B4332] text-[#C9A84C] font-extrabold text-sm flex items-center justify-center shrink-0">
                          {idx + 1}
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900 text-sm sm:text-base mb-1">
                            {fallbackStep.title}
                          </h3>
                          <p className="text-gray-600 text-sm leading-relaxed">
                            {fallbackStep.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right / Below: Online Request Form OR Manual Submission Info */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              {service.allowOnlineRequest ? (
                <LetterRequestForm service={service} />
              ) : (
                <div className="bg-white rounded-3xl p-6 md:p-8 border border-gray-100 shadow-lg space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 border border-amber-200/70 flex items-center justify-center shrink-0">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                        Pengajuan Tatap Muka
                      </span>
                      <h2 className="font-display font-bold text-gray-900 text-xl">
                        Pengurusan Manual di Balai Desa
                      </h2>
                    </div>
                  </div>

                  <p className="text-sm text-gray-600 leading-relaxed">
                    Layanan <strong>{service.title}</strong> saat ini diproses
                    secara langsung (manual) di Kantor Balai Desa Dlemer agar
                    verifikasi dokumen asli dan tanda tangan dapat dilakukan
                    secara akurat.
                  </p>

                  <div className="rounded-2xl bg-[#FAFAF8] border border-gray-100 p-4 space-y-2.5 text-sm text-gray-700">
                    <p className="font-bold text-[#1B4332] text-xs uppercase tracking-wider">
                      Cara Mengajukan:
                    </p>
                    <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-gray-600">
                      <li>
                        {templates.length > 0
                          ? 'Unduh format/template surat pada bagian di sebelah, lalu cetak dan isi lengkap.'
                          : 'Siapkan seluruh berkas persyaratan yang tertera di halaman ini.'}
                      </li>
                      <li>
                        Bawa dokumen persyaratan asli dan fotokopi ke{' '}
                        <strong>Balai Desa Dlemer, Kec. Kwanyar</strong>.
                      </li>
                      <li>
                        Serahkan kepada petugas pelayanan pada jam kerja
                        (Senin–Jumat, 08.00–14.00 WIB).
                      </li>
                    </ol>
                  </div>

                  <div className="pt-4 border-t border-gray-100 space-y-3">
                    <Link
                      href="/surat"
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1B4332] text-white font-semibold text-sm hover:bg-[#2D6A4F] transition"
                    >
                      Lihat Layanan Surat Lainnya
                    </Link>
                    <Link
                      href="/app"
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#FAFAF8] border border-gray-200 text-gray-700 font-semibold text-sm hover:bg-gray-100 transition"
                    >
                      <Smartphone className="w-4 h-4 text-[#1B4332]" />
                      Unduh Aplikasi Mobile Desa Dlemer
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

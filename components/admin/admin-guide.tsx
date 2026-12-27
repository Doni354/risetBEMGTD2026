'use client';

import { useState, useMemo } from 'react';
import {
  BookOpen,
  FileText,
  HelpCircle,
  Search,
  ChevronDown,
  CheckCircle2,
  Upload,
  Sliders,
  Send,
  Smartphone,
  ShoppingBag,
  CalendarDays,
  ShieldCheck,
  MapPin,
  Download,
  FileCheck2,
  Building2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

interface FaqItem {
  id: string;
  category: 'Layanan Surat' | 'Pengajuan Warga' | 'Umum & Akses';
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'Layanan Surat',
    question: 'Apa perbedaan mode "Pengajuan Online" dan "Unduh Format Saja"?',
    answer:
      'Saat toggle "Terima Pengajuan Online" AKTIF, warga dapat membaca syarat & panduan, mengunduh format surat, sekaligus mengisi form & mengunggah berkas secara online. Jika toggle DIMATIKAN ("Unduh Format Saja"), form pengajuan disembunyikan dan warga hanya diarahkan mengunduh format/blangko surat untuk dicetak lalu dibawa langsung ke Balai Desa.',
  },
  {
    id: 'faq-2',
    category: 'Layanan Surat',
    question: 'Apakah warga harus login dulu untuk sekadar mengunduh format surat?',
    answer:
      'Tidak perlu. Siapa pun dapat langsung melihat daftar persyaratan, langkah panduan, dan mengunduh file template/format surat secara gratis tanpa login. Login Google hanya diwajibkan saat warga ingin mengirim pengajuan surat secara online.',
  },
  {
    id: 'faq-3',
    category: 'Layanan Surat',
    question: 'Format dan ukuran file apa saja yang bisa diunggah untuk template & surat jadi?',
    answer:
      'Sistem mendukung file PDF (.pdf), Microsoft Word (.doc, .docx), serta gambar (.jpg, .jpeg, .png, .webp) dengan ukuran maksimal 10 MB per file. Untuk surat jadi bertanda tangan (digital), sangat disarankan menggunakan format PDF agar rapi saat dibuka warga di HP.',
  },
  {
    id: 'faq-4',
    category: 'Layanan Surat',
    question: 'Bagaimana cara membuat form isian yang berbeda-beda untuk tiap jenis surat?',
    answer:
      'Di halaman tambah/edit Jenis Layanan Surat, buka bagian "Form Pengajuan Dinamis". Data dasar pemohon (Nama, NIK, No. WhatsApp, Alamat) sudah otomatis disediakan sistem. Anda cukup menambahkan field khusus surat tersebut (misalnya "Penghasilan per Bulan" untuk SKTM atau "Nama Usaha" untuk SKU) dengan tipe Teks, Paragraf, Angka, Tanggal, Pilihan Dropdown, atau Upload Berkas. Tersedia juga tombol Preset Cepat (+ Foto KTP, + Foto KK, + Pengantar RT/RW, + Keperluan).',
  },
  {
    id: 'faq-5',
    category: 'Layanan Surat',
    question: 'Bagaimana cara menyembunyikan layanan surat sementara tanpa menghapusnya?',
    answer:
      'Buka tab "Jenis Layanan Surat", lalu klik tombol Nonaktifkan (atau matikan toggle "Layanan Aktif" di form edit). Layanan tidak akan tampil di website maupun aplikasi warga, namun data pengajuan lama tetap aman tersimpan.',
  },
  {
    id: 'faq-6',
    category: 'Pengajuan Warga',
    question: 'Apa perbedaan pilihan penyelesaian "Siap Diambil", "Upload Surat Digital", dan "Keduanya"?',
    answer:
      'Saat mengubah status pengajuan menjadi "Selesai", Anda bisa memilih: (1) Siap Diambil di Balai Desa — warga diberi tahu untuk datang mengambil surat fisik sesuai catatan jam layanan; (2) Upload Surat Digital (PDF) — Anda mengunggah file PDF yang sudah ditandatangani/stempel sehingga warga dapat langsung mengunduhnya di Aplikasi Warga; (3) Keduanya — warga bisa mengunduh file PDF sekaligus mengambil salinan fisiknya di Balai Desa.',
  },
  {
    id: 'faq-7',
    category: 'Pengajuan Warga',
    question: 'Bagaimana jika berkas lampiran warga (KTP/KK) buram atau tidak lengkap?',
    answer:
      'Klik tombol "Hubungi WhatsApp" pada detail pengajuan untuk mengonfirmasi langsung ke pemohon, atau ubah status menjadi "Ditolak" sambil menuliskan alasan jelasnya di kolom Catatan Admin (misal: "Foto KK buram, silakan ajukan ulang dengan foto yang jelas"). Catatan tersebut akan langsung terbaca warga di Aplikasi Mobile.',
  },
  {
    id: 'faq-8',
    category: 'Pengajuan Warga',
    question: 'Bagaimana cara warga memantau status pengajuan yang dibuat dari Website?',
    answer:
      'Karena website dan Aplikasi Mobile Desa Dlemer terhubung pada satu sistem login Google yang sama, warga cukup membuka Aplikasi Mobile Desa Dlemer (atau mengunduhnya di menu Aplikasi Warga) lalu login menggunakan akun Google yang sama. Semua pengajuan, kode tracking (SRT-YYYY-XXXX), catatan admin, dan file PDF surat jadi otomatis muncul di sana.',
  },
  {
    id: 'faq-9',
    category: 'Umum & Akses',
    question: 'Kenapa perangkat desa yang baru login belum bisa masuk ke Panel Admin?',
    answer:
      'Demi keamanan, setiap akun Google yang baru pertama kali masuk otomatis mendapatkan role "User (Warga)". Super Admin (doni.smpn1@gmail.com) perlu mempromosikan akun tersebut menjadi "Admin Desa" atau "Moderator" melalui menu Manajemen Role (RBAC).',
  },
  {
    id: 'faq-10',
    category: 'Umum & Akses',
    question: 'Apakah perubahan di Panel Admin langsung tampil di Website Publik dan Aplikasi Mobile?',
    answer:
      'Ya! Penambahan/perubahan Layanan Surat, pemrosesan Pengajuan, persetujuan Produk UMKM, Acara Desa, dan Profil Desa langsung tersimpan ke database utama dan otomatis terbarui di portal publik maupun aplikasi mobile.',
  },
];

export default function AdminGuide() {
  const [activeTab, setActiveTab] = useState<'surat' | 'modul' | 'faq'>('surat');
  const [faqSearch, setFaqSearch] = useState('');
  const [faqCategory, setFaqCategory] = useState<string>('Semua');
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');

  const filteredFaqs = useMemo(() => {
    return FAQ_ITEMS.filter((item) => {
      const matchesCat = faqCategory === 'Semua' || item.category === faqCategory;
      const q = faqSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [faqCategory, faqSearch]);

  return (
    <div className="space-y-6">
      {/* ── Header Banner ── */}
      <div className="bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] text-white rounded-3xl p-6 md:p-8 shadow-md relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:24px_24px]" />
        <div className="absolute -right-10 -top-10 w-56 h-56 bg-[#C9A84C]/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 bg-white/15 px-3 py-1 rounded-full text-xs font-semibold text-amber-300 mb-3">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Buku Panduan Perangkat Desa</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
            Panduan Penggunaan &amp; FAQ Admin Desa Dlemer
          </h2>
          <p className="text-white/75 text-xs md:text-sm mt-2 leading-relaxed">
            Pelajari alur pengelolaan <b>Layanan &amp; Pengajuan Surat</b>, cara
            menyusun form dinamis, memproses permohonan warga, hingga panduan
            modul UMKM, Acara, dan Hak Akses (RBAC).
          </p>
        </div>
      </div>

      {/* ── Navigation Tabs ── */}
      <div className="flex flex-wrap gap-1.5 bg-gray-100 p-1.5 rounded-2xl w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('surat')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'surat'
              ? 'bg-white text-[#1B4332] shadow-sm'
              : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          Panduan Layanan Surat
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('faq')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'faq'
              ? 'bg-white text-[#1B4332] shadow-sm'
              : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          FAQ Admin ({FAQ_ITEMS.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('modul')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'modul'
              ? 'bg-white text-[#1B4332] shadow-sm'
              : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Panduan Modul Lainnya
        </button>
      </div>

      {/* ── TAB 1: PANDUAN LAYANAN SURAT ── */}
      {activeTab === 'surat' && (
        <div className="space-y-6">
          {/* Quick Flow Overview */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm">
            <h3 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Send className="w-4 h-4 text-[#1B4332]" />
              Alur Besar Layanan Surat (Admin ↔ Warga)
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  step: '01',
                  title: 'Buat Layanan Surat',
                  desc: 'Admin menambah jenis surat, persyaratan, panduan, template PDF/DOCX, & field dinamis.',
                  color: 'bg-emerald-50 text-emerald-700 border-emerald-100',
                },
                {
                  step: '02',
                  title: 'Warga Unduh / Ajukan',
                  desc: 'Warga bisa langsung unduh format tanpa login, atau login Google untuk mengajukan online.',
                  color: 'bg-blue-50 text-blue-700 border-blue-100',
                },
                {
                  step: '03',
                  title: 'Admin Verifikasi',
                  desc: 'Admin cek data & berkas di tab Pengajuan Masuk, lalu ubah status ke Diproses / Selesai.',
                  color: 'bg-amber-50 text-amber-700 border-amber-100',
                },
                {
                  step: '04',
                  title: 'Warga Pantau di App',
                  desc: 'Warga cek status, baca catatan admin, ambil fisik di balai desa, atau unduh PDF TTD.',
                  color: 'bg-purple-50 text-purple-700 border-purple-100',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className={`rounded-2xl border p-4 ${item.color}`}
                >
                  <span className="text-xs font-extrabold tracking-wider uppercase opacity-70">
                    Langkah {item.step}
                  </span>
                  <h4 className="font-bold text-sm mt-1 text-gray-900">
                    {item.title}
                  </h4>
                  <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Part A: Cara Menambah Jenis Layanan Surat */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C9A84C] bg-[#C9A84C]/10 px-2.5 py-1 rounded-full">
                Bagian 1 · Master Layanan
              </span>
              <h3 className="text-lg font-bold text-gray-900 mt-2">
                Cara Menambah &amp; Mengatur Jenis Layanan Surat
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Buka menu <b>Layanan Surat</b> → tab <b>Jenis Layanan Surat</b> → klik <b>+ Tambah Layanan Surat</b>.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-gray-50/80 border border-gray-100 p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm text-gray-900">
                  <FileText className="w-4 h-4 text-[#1B4332]" />
                  1. Informasi Dasar &amp; Mode Layanan
                </div>
                <ul className="text-xs text-gray-600 space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>Isi <b>Nama Layanan</b> (contoh: <i>Surat Keterangan Tidak Mampu / SKTM</i>), kategori, deskripsi singkat, estimasi waktu, dan biaya.</li>
                  <li><b>Toggle Layanan Aktif</b>: matikan jika layanan ingin disembunyikan sementara dari publik.</li>
                  <li><b>Toggle Terima Pengajuan Online</b>: aktifkan agar warga bisa submit form online; matikan jika layanan khusus <b>Unduh Format &amp; Panduan Saja</b>.</li>
                </ul>
              </div>

              <div className="rounded-2xl bg-gray-50/80 border border-gray-100 p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm text-gray-900">
                  <CheckCircle2 className="w-4 h-4 text-[#1B4332]" />
                  2. Persyaratan &amp; Panduan Langkah-Langkah
                </div>
                <ul className="text-xs text-gray-600 space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>Tambahkan poin <b>Persyaratan Berkas</b> (misal: Fotokopi KTP, Fotokopi KK, Pengantar RT/RW).</li>
                  <li>Susun <b>Langkah-Langkah Panduan</b> secara berurutan (Step 1, 2, 3...) lengkap dengan judul dan penjelasan singkat agar warga tidak bingung.</li>
                </ul>
              </div>

              <div className="rounded-2xl bg-gray-50/80 border border-gray-100 p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm text-gray-900">
                  <Upload className="w-4 h-4 text-[#1B4332]" />
                  3. Upload Format / Template Surat
                </div>
                <ul className="text-xs text-gray-600 space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>Unggah satu atau beberapa file blangko/formulir (<code>.pdf</code>, <code>.doc</code>, <code>.docx</code>, maks 10 MB).</li>
                  <li>Template ini akan muncul di halaman detail surat dan bisa <b>langsung diunduh gratis oleh warga tanpa login</b> untuk dicetak.</li>
                </ul>
              </div>

              <div className="rounded-2xl bg-gray-50/80 border border-gray-100 p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm text-gray-900">
                  <Sliders className="w-4 h-4 text-[#1B4332]" />
                  4. Builder Form Pengajuan Dinamis
                </div>
                <ul className="text-xs text-gray-600 space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>Data dasar pemohon (<b>Nama, NIK, No. WA, Alamat</b>) sudah otomatis tersedia — tidak perlu dibuat ulang.</li>
                  <li>Gunakan <b>Preset Cepat</b> (<code>+ Foto KTP</code>, <code>+ Foto KK</code>, <code>+ Pengantar RT/RW</code>, <code>+ Keperluan</code>) atau tambah field kustom bertipe Teks, Paragraf, Angka, Tanggal, Pilihan Dropdown, atau Upload Berkas.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Part B: Cara Memproses Pengajuan Masuk */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                Bagian 2 · Verifikasi &amp; Output Surat
              </span>
              <h3 className="text-lg font-bold text-gray-900 mt-2">
                Cara Memproses Pengajuan Masuk dari Warga
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Buka menu <b>Layanan Surat</b> → tab <b>Pengajuan Masuk</b> → klik salah satu permohonan untuk membuka panel detail.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4 space-y-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-gray-900">
                  Opsi 1: Siap Diambil (Pickup)
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Gunakan jika surat harus diambil fisik di Balai Desa. Tulis jam layanan &amp; berkas asli yang perlu dibawa di kolom <b>Catatan Admin</b>.
                </p>
              </div>

              <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4 space-y-2">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-gray-900">
                  Opsi 2: Surat Digital TTD (PDF)
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Unggah file PDF surat yang sudah ditandatangani &amp; distempel. Warga dapat langsung mengunduh file tersebut dari Aplikasi Mobile.
                </p>
              </div>

              <div className="rounded-2xl border border-amber-100 bg-amber-50/40 p-4 space-y-2">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Download className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-gray-900">
                  Opsi 3: Keduanya (Digital + Fisik)
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Cocok bila surat sudah tersedia versi PDF untuk keperluan cepat, sekaligus versi cetak berstempel basah bisa diambil di Balai Desa.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-amber-50 border border-amber-200/80 p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 leading-relaxed">
                <b>Tips Komunikasi Cepat:</b> Jika ada kekurangan berkas atau perlu klarifikasi data, gunakan tombol <b>Hubungi WhatsApp</b> di dalam detail pengajuan untuk langsung chat pemohon, dan pastikan selalu mengisi <b>Catatan Admin</b> setiap mengubah status agar warga mendapatkan informasi jelas di Aplikasi Mobile.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: FAQ INTERAKTIF ── */}
      {activeTab === 'faq' && (
        <div className="space-y-4">
          {/* Search & Category Filter */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-faq-search"
                name="admin-faq-search"
                type="text"
                value={faqSearch}
                onChange={(e) => setFaqSearch(e.target.value)}
                placeholder="Cari pertanyaan panduan..."
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] bg-gray-50/50"
              />
            </div>

            <div className="flex flex-wrap gap-1.5 w-full sm:w-auto">
              {['Semua', 'Layanan Surat', 'Pengajuan Warga', 'Umum & Akses'].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFaqCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                      faqCategory === cat
                        ? 'bg-[#1B4332] text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>
          </div>

          {/* FAQ Accordion List */}
          {filteredFaqs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-400">
              <HelpCircle className="w-10 h-10 mx-auto text-gray-300 mb-2" />
              <p className="text-sm font-medium text-gray-600">
                Tidak ada FAQ yang cocok dengan pencarian Anda.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredFaqs.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-gray-50/60 transition"
                    >
                      <div className="space-y-1">
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#1B4332]/8 text-[#1B4332]">
                          {item.category}
                        </span>
                        <p className="font-semibold text-sm text-gray-900">
                          {item.question}
                        </p>
                      </div>
                      <ChevronDown
                        className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#1B4332]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 pt-1 text-sm text-gray-600 leading-relaxed border-t border-gray-50 bg-gray-50/30">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 3: PANDUAN MODUL LAINNYA ── */}
      {activeTab === 'modul' && (
        <div className="grid md:grid-cols-2 gap-5">
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-base">Produk UMKM</h3>
                <p className="text-xs text-gray-400">Moderasi &amp; katalog usaha warga</p>
              </div>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Produk yang diajukan warga melalui Aplikasi Mobile akan masuk ke tab <b>Menunggu</b>. Admin dapat memeriksa foto, harga, dan nomor WhatsApp penjual lalu klik <b>Setujui</b> agar tayang di marketplace desa. Produk yang dibuat langsung oleh Admin otomatis berstatus disetujui.
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-base">Acara Desa</h3>
                <p className="text-xs text-gray-400">Agenda kegiatan &amp; pengumuman</p>
              </div>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Kelola jadwal pengajian, rapat warga, turnamen, hingga kerja bakti. Sama seperti UMKM, acara yang didaftarkan panitia/warga lewat Aplikasi Mobile perlu disetujui Admin sebelum muncul di kalender website resmi.
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-base">Profil Desa</h3>
                <p className="text-xs text-gray-400">Statistik, Visi Misi &amp; Kontak</p>
              </div>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Perbarui deskripsi desa, Visi &amp; Misi, jumlah penduduk/KK, luas wilayah, potensi unggulan, serta nomor WhatsApp resmi desa (cukup masukkan nomor biasa seperti <code>081234567890</code>, sistem otomatis mengubahnya menjadi link WhatsApp).
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-base">Manajemen Role (RBAC) &amp; Mobile</h3>
                <p className="text-xs text-gray-400">Keamanan akses &amp; Aplikasi Warga</p>
              </div>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Super Admin dapat mengatur hak akses akun terdaftar (<b>User</b>, <b>Moderator</b>, <b>Admin Desa</b>, <b>Super Admin</b>). Sementara fitur <b>Zona Bahaya</b> di Dashboard hanya tersedia untuk Super Admin guna membersihkan data uji coba sebelum peluncuran resmi.
            </p>
            <div className="pt-1 flex items-center gap-2 text-xs text-[#1B4332] font-semibold">
              <Smartphone className="w-4 h-4 text-[#C9A84C]" />
              <span>Warga dapat mengunduh APK resmi di halaman /app</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


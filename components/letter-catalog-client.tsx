'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { LetterService } from '@/lib/types';
import {
  Search,
  X,
  Clock,
  Banknote,
  ClipboardList,
  FileDown,
  ArrowRight,
  FileText,
  Globe,
  Printer,
  RotateCcw,
} from 'lucide-react';

interface LetterCatalogClientProps {
  services: LetterService[];
}

export default function LetterCatalogClient({
  services,
}: LetterCatalogClientProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(services.map((s) => s.category).filter(Boolean))
    );
    return ['Semua', ...unique];
  }, [services]);

  const filteredServices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return services.filter((service) => {
      const matchesCategory =
        selectedCategory === 'Semua' || service.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        service.title.toLowerCase().includes(query) ||
        service.description.toLowerCase().includes(query) ||
        service.category.toLowerCase().includes(query)
      );
    });
  }, [services, searchQuery, selectedCategory]);

  if (services.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 md:p-16 text-center max-w-xl mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-[#1B4332]/8 text-[#1B4332] flex items-center justify-center mx-auto mb-5">
          <FileText className="w-8 h-8" />
        </div>
        <h2 className="font-display text-2xl font-bold text-gray-900 mb-3">
          Layanan Surat Segera Tersedia
        </h2>
        <p className="text-gray-500 text-sm leading-relaxed mb-8">
          Pemerintah Desa Dlemer sedang menyiapkan daftar layanan surat dan
          format dokumen untuk warga. Untuk keperluan mendesak, silakan hubungi
          Balai Desa Dlemer atau pantau pembaruan melalui aplikasi warga.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/app"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1B4332] text-white font-semibold text-sm hover:bg-[#2D6A4F] transition shadow-sm"
          >
            Unduh Aplikasi Warga
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-gray-200 text-gray-600 font-semibold text-sm hover:bg-gray-50 transition"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Search & Category Filter Bar */}
      <div className="bg-white rounded-3xl p-5 md:p-6 border border-gray-100 shadow-sm space-y-5">
        <div className="relative">
          <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="search-letter-services"
            name="search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari layanan surat (contoh: Domisili, SKU, SKTM, Pengantar Nikah)..."
            className="w-full pl-12 pr-11 py-3.5 rounded-2xl bg-[#FAFAF8] border border-gray-200 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-200/60 transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 ${
                  active
                    ? 'bg-[#1B4332] text-white shadow-sm'
                    : 'bg-[#FAFAF8] text-gray-600 border border-gray-200/80 hover:border-[#1B4332]/30 hover:text-[#1B4332]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs sm:text-sm text-gray-500 px-1">
        <span>
          Menampilkan{' '}
          <strong className="text-gray-900">{filteredServices.length}</strong>{' '}
          dari <strong className="text-gray-900">{services.length}</strong>{' '}
          layanan surat
        </span>
        {(searchQuery || selectedCategory !== 'Semua') && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('Semua');
            }}
            className="inline-flex items-center gap-1.5 text-[#1B4332] font-semibold hover:underline"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filter
          </button>
        )}
      </div>

      {/* Services Grid or No Match State */}
      {filteredServices.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center max-w-lg mx-auto shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-gray-100 text-gray-400 flex items-center justify-center mx-auto mb-4">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">
            Layanan Tidak Ditemukan
          </h3>
          <p className="text-gray-500 text-sm mb-6">
            Tidak ada jenis surat yang cocok dengan kata kunci atau kategori
            yang dipilih.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('Semua');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] transition"
          >
            <RotateCcw className="w-4 h-4" />
            Tampilkan Semua Layanan
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((service) => {
            const reqCount = service.requirements?.length || 0;
            const templateCount = service.templates?.length || 0;

            return (
              <Link
                key={service.id}
                href={`/surat/${service.id}`}
                className="group bg-white rounded-3xl p-6 border border-gray-100 hover:border-[#1B4332]/25 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col hover:-translate-y-1 relative overflow-hidden"
              >
                {/* Decorative top accent */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#1B4332] via-[#2D6A4F] to-[#C9A84C] opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                {/* Badges Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <span className="px-3 py-1 rounded-full bg-[#1B4332]/8 text-[#1B4332] text-[11px] font-bold tracking-wide uppercase">
                    {service.category}
                  </span>

                  {service.allowOnlineRequest ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[11px] font-semibold">
                      <Globe className="w-3 h-3" />
                      Pengajuan Online
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/70 text-[11px] font-semibold">
                      <Printer className="w-3 h-3" />
                      Unduh Format Saja
                    </span>
                  )}
                </div>

                {/* Title & Description */}
                <h3 className="font-bold text-gray-900 text-lg mb-2.5 group-hover:text-[#1B4332] transition-colors leading-snug">
                  {service.title}
                </h3>

                <p className="text-gray-500 text-sm line-clamp-3 leading-relaxed mb-5 flex-1">
                  {service.description}
                </p>

                {/* Info Meta Grid */}
                <div className="grid grid-cols-2 gap-2.5 mb-4 p-3 rounded-2xl bg-[#FAFAF8] border border-gray-100">
                  <div className="flex items-start gap-2 min-w-0">
                    <Clock className="w-4 h-4 text-[#C9A84C] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">
                        Estimasi
                      </p>
                      <p className="text-xs font-bold text-gray-800 truncate">
                        {service.estimatedTime || '1–3 Hari Kerja'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 min-w-0">
                    <Banknote className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">
                        Biaya
                      </p>
                      <p className="text-xs font-bold text-gray-800 truncate">
                        {service.fee || 'Gratis'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Counts Chips */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mb-5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-50 border border-gray-100">
                    <ClipboardList className="w-3.5 h-3.5 text-[#1B4332]" />
                    <span>{reqCount} Persyaratan</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-50 border border-gray-100">
                    <FileDown className="w-3.5 h-3.5 text-[#C9A84C]" />
                    <span>{templateCount} Format Unduhan</span>
                  </span>
                </div>

                {/* CTA Footer */}
                <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-sm font-bold text-[#1B4332]">
                  <span>
                    {service.allowOnlineRequest
                      ? 'Lihat Detail & Ajukan'
                      : 'Lihat Panduan & Unduh'}
                  </span>
                  <div className="w-8 h-8 rounded-full bg-[#1B4332]/8 group-hover:bg-[#1B4332] group-hover:text-white flex items-center justify-center transition-all duration-300">
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

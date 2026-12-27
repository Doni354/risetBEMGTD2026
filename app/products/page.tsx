'use client';

import Link from 'next/link';

import { useEffect, useMemo, useState } from 'react';
import { Product, getItemImages } from '@/lib/types';
import { MessageCircle, ShoppingBag, Store, ShieldCheck, Smartphone } from 'lucide-react';
import Navbar from '@/components/navbar';
import Footer from '@/components/footer';

interface ProductsResponse {
  products: Product[];
  page: number;
  hasMore: boolean;
  pageSize: number;
}

/**
 * Marketplace Produk Desa
 * Menampilkan katalog produk yang di-approve admin.
 * Mendukung filter kategori dan pagination.
 */
export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean))),
    [products]
  );

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/products?page=${page}`, { cache: 'no-store' });
        const data: ProductsResponse = await response.json();

        if (page === 1) {
          setProducts(data.products);
        } else {
          setProducts((prev) => [...prev, ...data.products]);
        }
        setHasMore(data.hasMore);
      } catch (error) {
        console.error('Failed to fetch products:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [page]);

  const filteredProducts =
    selectedCategory === 'all'
      ? products
      : products.filter((p) => p.category === selectedCategory);

  return (
    <div className="min-h-screen bg-[#FAFAF8] flex flex-col">
      <Navbar />
      <main className="flex-1">
        {/* ── Emerald Hero Section (Consistent with /surat, /events & /app) ── */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#1B4332] via-[#143427] to-[#0D2B1D] text-white py-20 px-4">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:32px_32px]" />
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#C9A84C]/15 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4 pointer-events-none" />

          <div className="max-w-6xl mx-auto relative z-10 text-center">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-full border border-white/15 text-xs font-semibold text-[#C9A84C] mb-5">
              <Store className="w-3.5 h-3.5" />
              <span>Marketplace UMKM Desa Dlemer</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold text-white leading-tight tracking-tight mb-5">
              Produk Unggulan{' '}
              <span className="text-[#C9A84C]">Desa Dlemer</span>
            </h1>

            <p className="text-white/75 text-base md:text-lg max-w-2xl mx-auto leading-relaxed mb-8">
              Dukung ekonomi lokal dengan membeli kuliner khas, kerajinan
              tangan, dan hasil bumi berkualitas langsung dari warga Desa
              Dlemer.
            </p>

            {/* Feature Pills */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm text-white/90">
                <ShoppingBag className="w-4 h-4 text-[#C9A84C]" />
                <span>Langsung dari Pengrajin &amp; UMKM Lokal</span>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm text-white/90">
                <ShieldCheck className="w-4 h-4 text-[#C9A84C]" />
                <span>Terverifikasi Pemerintah Desa</span>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/15 text-xs sm:text-sm text-white/90">
                <Smartphone className="w-4 h-4 text-[#C9A84C]" />
                <span>Pesan Praktis via WhatsApp</span>
              </div>
            </div>
          </div>
        </section>

        {/* Content */}
        <section className="py-12 px-4">
          <div className="max-w-6xl mx-auto">
            {/* Category Filter */}
            {categories.length > 0 && (
              <div className="mb-8 flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                    selectedCategory === 'all'
                      ? 'bg-[#1B4332] text-white'
                      : 'bg-white text-gray-600 border border-gray-200 hover:border-[#1B4332]/30'
                  }`}
                >
                  Semua Produk
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                      selectedCategory === cat
                        ? 'bg-[#1B4332] text-white'
                        : 'bg-white text-gray-600 border border-gray-200 hover:border-[#1B4332]/30'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {/* Products Grid */}
            {loading && products.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-8 h-8 border-2 border-[#1B4332] border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-gray-500 mt-4 text-sm">Memuat produk...</p>
              </div>
            ) : filteredProducts.length > 0 ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                  {filteredProducts.map((product) => {
                    const productImages = getItemImages(product);
                    const cover = productImages[0] || product.imageUrl;
                    return (
                      <Link
                        href={`/products/${product.id}`}
                        key={product.id}
                        className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-lg transition-all group relative block"
                      >
                        {cover ? (
                          <div className="h-52 overflow-hidden relative">
                            <img
                              src={cover}
                              alt={product.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            {productImages.length > 1 && (
                              <span className="absolute bottom-2.5 right-2.5 bg-black/60 backdrop-blur-sm text-white text-[10px] font-semibold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                                📷 {productImages.length} Foto
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="h-52 bg-gray-100 flex items-center justify-center text-4xl">
                            🛍️
                          </div>
                        )}
                      <div className="p-5">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h3 className="font-bold text-gray-900 group-hover:text-[#1B4332] transition-colors">{product.name}</h3>
                            <span className="text-xs text-[#1B4332] bg-[#1B4332]/5 px-2 py-0.5 rounded-full font-medium inline-block mt-1">
                              {product.category}
                            </span>
                          </div>
                          {product.stock === 0 && (
                            <span className="text-xs font-semibold text-red-600 bg-red-50 px-2 py-1 rounded-lg">
                              Habis
                            </span>
                          )}
                        </div>
                        <p className="text-gray-500 text-sm line-clamp-2 my-3">{product.description}</p>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xl font-bold text-[#1B4332]">
                              Rp {product.price.toLocaleString('id-ID')}
                            </p>
                            {product.stock > 0 && (
                              <p className="text-xs text-gray-400">Stok: {product.stock}</p>
                            )}
                          </div>
                          <button
                            onClick={(e) => { 
                              e.preventDefault(); 
                              e.stopPropagation();
                              if (product.stock > 0) window.open(product.whatsappLink, '_blank'); 
                            }}
                            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition z-10 relative ${
                              product.stock > 0
                                ? 'bg-green-600 text-white hover:bg-green-700'
                                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                            }`}
                          >
                            <MessageCircle className="w-4 h-4" />
                            Pesan
                          </button>
                        </div>
                      </div>
                    </Link>
                  );
                })}
                </div>

                {hasMore && (
                  <div className="flex justify-center">
                    <button
                      onClick={() => setPage((prev) => prev + 1)}
                      disabled={loading}
                      className="px-8 py-3 bg-[#1B4332] text-white rounded-xl font-semibold hover:bg-[#1B4332]/90 transition disabled:opacity-50 text-sm"
                    >
                      {loading ? 'Memuat...' : 'Muat Lebih Banyak'}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center max-w-lg mx-auto shadow-sm">
                <ShoppingBag className="w-12 h-12 text-[#C9A84C] mx-auto mb-3" />
                <h3 className="text-xl font-bold text-gray-900 mb-2">Belum Ada Produk Ditampilkan</h3>
                <p className="text-gray-500 text-sm leading-relaxed mb-6">
                  Produk UMKM desa akan segera ditampilkan di sini. Jika Anda warga atau pengusaha di Desa Dlemer, daftarkan produk Anda sekarang lewat aplikasi resmi!
                </p>
                <Link
                  href="/app"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1B4332] text-white font-semibold text-sm hover:bg-[#2D6A4F] transition shadow-sm"
                >
                  Unduh Aplikasi Warga untuk Pengajuan
                </Link>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

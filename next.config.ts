import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Statik CSP: nonce kullanmak tüm sayfaları dinamik render'a zorlar,
// bu da herkese açık blog sayfalarının statik kalmasını engeller.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // Turbopack'in dosya sistemi önbelleği bu projede bayat CSS üretti: canlı sitede yeni kod
    // ama ilk dağıtımdan kalma eski globals.css derlemesi görüldü, yerelde de dev ve build'de
    // yeni CSS kuralları görünmedi. Önbellek kapatılır; derleme birkaç saniye uzar.
    turbopackFileSystemCacheForBuild: false,
    turbopackFileSystemCacheForDev: false,
  },
  // Geliştirme terminaline sunucu işlemi argümanlarını (şifreler dahil) yazma
  logging: {
    serverFunctions: false,
  },
  // dev sunucusu 127.0.0.1'den açıldığında JS'yi engellemesin (yoksa sayfa hydrate olmaz,
  // formlar JavaScript'siz gönderilir)
  allowedDevOrigins: ["127.0.0.1"],
  cacheComponents: true,
  partialPrefetching: true,
  // eski adresler (blog, kategori, etiket) kalıcı olarak yeni yerlerine taşınır
  async redirects() {
    return [
      { source: "/blog/:slug", destination: "/yazilar/:slug", permanent: true },
      { source: "/kategori/:path*", destination: "/yazilar", permanent: true },
      { source: "/etiket/:path*", destination: "/yazilar", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

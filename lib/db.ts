import { PrismaNeon, PrismaNeonHttp } from "@prisma/adapter-neon"

import { PrismaClient } from "./generated/prisma/client"

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient
  prismaRead?: PrismaClient
}

const connectionString = process.env.DATABASE_URL

// Yanlış biçimli adres, sürücünün anlaşılmaz hatalarıyla ("[object ErrorEvent]", "Wrong URL scheme")
// derlemeyi düşürür; nedeni açıkça söyle (değerin kendisini yazdırmadan).
function checkConnectionString(value: string | undefined) {
  if (!value) throw new Error("DATABASE_URL tanımlı değil (Vercel: Settings → Environment Variables).")
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error("DATABASE_URL geçerli bir adres değil: tırnak, boşluk ya da 'psql' komutu olmadan yalnızca postgresql://... yazılmalı.")
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol))
    throw new Error(`DATABASE_URL "${url.protocol}//" ile başlıyor; Neon bağlantı adresi postgresql:// ile başlamalı.`)
  if (!url.username || url.pathname.length <= 1)
    throw new Error("DATABASE_URL içinde kullanıcı adı veya veritabanı adı eksik (postgresql://kullanici:sifre@sunucu/veritabani).")
}
checkConnectionString(connectionString)

// Admin işlemleri ve betikler: WebSocket havuzu (işlem/transaction desteği gerekir)
export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaNeon({ connectionString }),
  })

// Herkese açık okuma sorguları (lib/queries): HTTP üzerinden, WebSocket açmaz.
// Derleme sırasında (generateStaticParams, sayfa üretimi) bu sorgular çalışır; Vercel derlemesinde
// WebSocket bağlantısı "[object ErrorEvent]" ile düştüğü için okuma tarafı HTTP sürücüsüne alındı.
// HTTP sürücüsü işlem desteklemez: buradan yalnızca okuma yapılır, yazma için `db` kullanılır.
export const dbRead =
  globalForPrisma.prismaRead ??
  new PrismaClient({
    adapter: new PrismaNeonHttp(connectionString ?? "", {}),
  })

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db
  globalForPrisma.prismaRead = dbRead
}

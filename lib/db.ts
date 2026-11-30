import { PrismaNeon, PrismaNeonHttp } from "@prisma/adapter-neon"

import { PrismaClient } from "./generated/prisma/client"

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient
  prismaRead?: PrismaClient
}

const connectionString = process.env.DATABASE_URL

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

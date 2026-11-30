import { redirect } from "next/navigation"

import { auth } from "@/auth"

// Her admin server action'ının ve route handler'ının başında çağrılır.
export async function requireAdmin() {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Yetkisiz erişim")
  return session
}

// Admin sayfalarında veriyi okuyan her bileşenin başında çağrılır (connection() sonrası).
// Layout'taki kontrol yetmez: Next.js sayfayı layout'tan bağımsız render edebilir.
export async function requireAdminPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/admin")
  return session
}

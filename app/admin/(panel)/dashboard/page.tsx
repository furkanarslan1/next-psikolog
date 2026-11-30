import {
  AlertCircleIcon,
  CheckCircle2Icon,
  ChevronRightIcon,
  ExternalLinkIcon,
  PlusIcon,
} from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { db } from "@/lib/db"
import { requireAdminPage } from "@/lib/require-admin"

export const metadata: Metadata = {
  title: "Panel",
  robots: { index: false, follow: false },
}

// ana sayfadaki "Öne çıkanlar" kaydırıcısının gösterdiği en fazla kayıt (lib/queries/posts.ts)
const FEATURED_LIMIT = 6

const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
})

export default function DashboardPage() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Panel</h1>
        <div className="flex gap-2">
          <a href="/" target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
            <ExternalLinkIcon />
            Siteyi görüntüle
          </a>
          <Link href="/admin/posts/new" className={buttonVariants()}>
            <PlusIcon />
            Yeni yazı
          </Link>
        </div>
      </div>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </>
  )
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-24 w-full" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  )
}

async function DashboardContent() {
  await connection()
  await requireAdminPage()

  const [statusGroups, featured, translations, recent, hero, about, contact] = await Promise.all([
    db.post.groupBy({ by: ["status"], _count: { _all: true } }),
    db.post.count({ where: { status: "PUBLISHED", featured: true } }),
    db.post.count({ where: { status: "PUBLISHED", type: "CEVIRI" } }),
    db.post.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, title: true, status: true, updatedAt: true },
    }),
    db.hero.findUnique({ where: { id: "main" } }),
    db.about.findUnique({ where: { id: "main" }, select: { contentFr: true } }),
    db.contact.findUnique({ where: { id: "main" } }),
  ])

  const countOf = (status: "PUBLISHED" | "DRAFT") =>
    statusGroups.find((group) => group.status === status)?._count._all ?? 0
  const published = countOf("PUBLISHED")
  const drafts = countOf("DRAFT")

  const stats = [
    { label: "Yayında", value: published, href: "/admin/posts" },
    { label: "Taslak", value: drafts, href: "/admin/posts" },
    { label: "Öne çıkan", value: `${featured} / ${FEATURED_LIMIT}`, href: "/admin/posts" },
    { label: "Yayındaki çeviri", value: translations, href: "/admin/posts" },
  ]

  const warnings: { text: string; href: string }[] = []
  if (!hero) warnings.push({ text: "Ana sayfa başlığı (Hero) girilmemiş", href: "/admin/hero" })
  else if (!hero.description) warnings.push({ text: "Ana sayfa açıklaması boş", href: "/admin/hero" })
  if (!hero?.descriptionFr)
    warnings.push({ text: "Fransızca ana sayfa açıklaması boş", href: "/admin/hero" })
  if (!about) warnings.push({ text: "Hakkımda metni girilmemiş", href: "/admin/about" })
  if (!about?.contentFr)
    warnings.push({
      text: "Fransızca Hakkımda (Présentation) boş: sitede \"bientôt disponible\" yazıyor",
      href: "/admin/about",
    })
  if (!contact?.email && !contact?.phone && !contact?.whatsapp)
    warnings.push({ text: "Hiç iletişim kanalı (e-posta, telefon, WhatsApp) girilmemiş", href: "/admin/contact" })
  if (published === 0) warnings.push({ text: "Yayında hiç yazı yok", href: "/admin/posts" })
  if (featured > FEATURED_LIMIT)
    warnings.push({
      text: `${featured} yazı öne çıkarılmış; ana sayfada yalnızca en yeni ${FEATURED_LIMIT} tanesi görünür`,
      href: "/admin/posts",
    })

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="rounded-xl transition-colors hover:bg-muted/50">
            <Card className="h-full bg-transparent">
              <CardHeader>
                <CardDescription>{stat.label}</CardDescription>
                <CardTitle className="text-3xl tabular-nums">{stat.value}</CardTitle>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Yapılacaklar</CardTitle>
            <CardDescription>Sitede eksik görünen içerikler</CardDescription>
          </CardHeader>
          <CardContent>
            {warnings.length === 0 ? (
              <p className="flex items-center gap-2 text-sm">
                <CheckCircle2Icon className="size-4 text-emerald-600" aria-hidden />
                Her şey tamam, eksik içerik yok.
              </p>
            ) : (
              <ul className="flex flex-col">
                {warnings.map((warning) => (
                  <li key={warning.text}>
                    <Link
                      href={warning.href}
                      className="-mx-2 flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-muted"
                    >
                      <AlertCircleIcon className="size-4 shrink-0 text-amber-600" aria-hidden />
                      <span className="flex-1">{warning.text}</span>
                      <ChevronRightIcon className="size-4 text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Son düzenlenenler</CardTitle>
            <CardDescription>
              <Link href="/admin/posts" className="hover:underline">
                Tüm yazılar →
              </Link>
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">Henüz kayıt yok.</p>
            ) : (
              <ul className="flex flex-col">
                {recent.map((post) => (
                  <li key={post.id}>
                    <Link
                      href={`/admin/posts/${post.id}`}
                      className="-mx-2 flex items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted"
                    >
                      <span className="flex-1 truncate font-medium">{post.title}</span>
                      <Badge variant={post.status === "PUBLISHED" ? "default" : "secondary"}>
                        {post.status === "PUBLISHED" ? "Yayında" : "Taslak"}
                      </Badge>
                      <span className="hidden shrink-0 text-muted-foreground sm:inline">
                        {dateFormat.format(post.updatedAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

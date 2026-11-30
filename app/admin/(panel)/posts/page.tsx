import { PlusIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"

import { PostsTable } from "@/components/admin/posts-table"
import { TableSkeleton } from "@/components/admin/skeletons"
import { buttonVariants } from "@/components/ui/button"
import { db } from "@/lib/db"
import { requireAdminPage } from "@/lib/require-admin"

export const metadata: Metadata = {
  title: "Yazılar",
  robots: { index: false, follow: false },
}

export default function PostsPage() {
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Yazılar</h1>
        <Link href="/admin/posts/new" className={buttonVariants()}>
          <PlusIcon />
          Yeni yazı
        </Link>
      </div>
      <Suspense fallback={<TableSkeleton />}>
        <PostsList />
      </Suspense>
    </>
  )
}

async function PostsList() {
  await connection()
  await requireAdminPage()
  const posts = await db.post.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      type: true,
      lang: true,
      featured: true,
      updatedAt: true,
    },
  })

  return <PostsTable posts={posts} />
}

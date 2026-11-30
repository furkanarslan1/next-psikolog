"use client"

import { ExternalLinkIcon, PencilIcon, SearchIcon, StarIcon } from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"

import { deletePostAction } from "@/app/admin/(panel)/posts/actions"
import { DeleteButton } from "@/components/delete-button"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

export type AdminPostRow = {
  id: string
  title: string
  slug: string
  status: "DRAFT" | "PUBLISHED"
  type: "YAZI" | "CEVIRI"
  lang: string
  featured: boolean
  updatedAt: Date
}

type StatusFilter = "all" | "PUBLISHED" | "DRAFT"
type TypeFilter = "all" | "YAZI" | "CEVIRI"

const typeItems = [
  { value: "all", label: "Tüm türler" },
  { value: "YAZI", label: "Yazı" },
  { value: "CEVIRI", label: "Çeviri" },
]

const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
})

// Türkçe büyük/küçük harf ve aksan farkını yok sayan arama
const normalize = (value: string) =>
  value.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "")

export function PostsTable({ posts }: { posts: AdminPostRow[] }) {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<StatusFilter>("all")
  const [type, setType] = useState<TypeFilter>("all")

  const counts = useMemo(
    () => ({
      all: posts.length,
      PUBLISHED: posts.filter((post) => post.status === "PUBLISHED").length,
      DRAFT: posts.filter((post) => post.status === "DRAFT").length,
    }),
    [posts]
  )

  const visible = useMemo(() => {
    const needle = normalize(query.trim())
    return posts.filter(
      (post) =>
        (status === "all" || post.status === status) &&
        (type === "all" || post.type === type) &&
        (needle === "" || normalize(post.title).includes(needle))
    )
  }, [posts, query, status, type])

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed p-8">
        <p className="text-muted-foreground">Henüz kayıt yok.</p>
        <Link href="/admin/posts/new" className={buttonVariants()}>
          İlk yazıyı oluştur
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Tabs value={status} onValueChange={(value) => setStatus(value as StatusFilter)}>
          <TabsList>
            <TabsTrigger value="all">Tümü ({counts.all})</TabsTrigger>
            <TabsTrigger value="PUBLISHED">Yayında ({counts.PUBLISHED})</TabsTrigger>
            <TabsTrigger value="DRAFT">Taslak ({counts.DRAFT})</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex gap-2">
          <div className="relative flex-1 md:w-64 md:flex-none">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Başlıkta ara"
              aria-label="Başlıkta ara"
              className="pl-8"
            />
          </div>
          <Select
            items={typeItems}
            value={type}
            onValueChange={(value) => value && setType(value as TypeFilter)}
          >
            <SelectTrigger aria-label="Tür" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {typeItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-muted-foreground">
          Bu filtreye uyan kayıt yok.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Başlık</TableHead>
              <TableHead>Durum</TableHead>
              <TableHead>Tür</TableHead>
              <TableHead>Son güncelleme</TableHead>
              <TableHead className="w-32" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((post) => (
              <TableRow key={post.id}>
                <TableCell className="max-w-96">
                  <Link
                    href={`/admin/posts/${post.id}`}
                    className="flex items-center gap-1.5 font-medium hover:underline"
                  >
                    {post.featured && (
                      <StarIcon
                        className="size-3.5 shrink-0 fill-amber-400 text-amber-500"
                        aria-label="Ana sayfada öne çıkan"
                      />
                    )}
                    <span className="truncate">{post.title}</span>
                  </Link>
                  <span className="block truncate text-xs text-muted-foreground">
                    /yazilar/{post.slug}
                    {post.lang === "fr" && " · Fransızca"}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant={post.status === "PUBLISHED" ? "default" : "secondary"}>
                    {post.status === "PUBLISHED" ? "Yayında" : "Taslak"}
                  </Badge>
                </TableCell>
                <TableCell>{post.type === "CEVIRI" ? "Çeviri" : "Yazı"}</TableCell>
                <TableCell className="text-muted-foreground">{dateFormat.format(post.updatedAt)}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    {post.status === "PUBLISHED" && (
                      <a
                        href={`/yazilar/${post.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Sitede görüntüle"
                        title="Sitede görüntüle"
                        className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                      >
                        <ExternalLinkIcon />
                      </a>
                    )}
                    <Link
                      href={`/admin/posts/${post.id}`}
                      aria-label="Düzenle"
                      title="Düzenle"
                      className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                    >
                      <PencilIcon />
                    </Link>
                    <DeleteButton
                      label="Sil"
                      description={`"${post.title}" kalıcı olarak silinecek. Bu işlem geri alınamaz.`}
                      onDelete={() => deletePostAction(post.id)}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}

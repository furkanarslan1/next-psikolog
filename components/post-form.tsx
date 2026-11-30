"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { ExternalLinkIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import {
  createPostAction,
  updatePostAction,
} from "@/app/admin/(panel)/posts/actions"
import { runAction, SaveStatus, UnsavedChangesGuard } from "@/components/admin/form-helpers"
import { RichTextEditor } from "@/components/rich-text-editor"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { postSchema, type PostValues } from "@/lib/validations/post"

type Status = PostValues["status"]

const emptyValues: PostValues = {
  type: "YAZI",
  lang: "tr",
  title: "",
  excerpt: "",
  content: "",
  fullText: true,
  featured: false,
  publishedIn: "",
  originalAuthor: "",
  originalTitle: "",
  originalLang: "",
  sourceCitation: "",
  sourceUrl: "",
  status: "DRAFT",
  metaTitle: "",
  metaDescription: "",
}

const typeItems = [
  { value: "YAZI", label: "Yazı" },
  { value: "CEVIRI", label: "Çeviri" },
]

const langItems = [
  { value: "tr", label: "Türkçe" },
  { value: "fr", label: "Fransızca" },
]

function successMessage(previous: Status, next: Status, created: boolean) {
  if (created) return next === "PUBLISHED" ? "Yazı yayınlandı" : "Taslak oluşturuldu"
  if (previous !== next) return next === "PUBLISHED" ? "Yazı yayınlandı" : "Yazı yayından kaldırıldı (taslak)"
  return next === "PUBLISHED" ? "Değişiklikler yayında" : "Taslak kaydedildi"
}

export function PostForm({
  postId,
  initialValues,
  slug: initialSlug,
  everPublished = false,
}: {
  postId?: string
  initialValues?: PostValues
  slug?: string
  everPublished?: boolean
}) {
  const router = useRouter()
  const [slug, setSlug] = useState(initialSlug)

  const form = useForm<PostValues>({
    resolver: zodResolver(postSchema),
    defaultValues: initialValues ?? emptyValues,
  })
  const { isDirty, isSubmitting } = form.formState

  const type = useWatch({ control: form.control, name: "type" })
  const fullText = useWatch({ control: form.control, name: "fullText" })
  const status = useWatch({ control: form.control, name: "status" })
  const published = status === "PUBLISHED"

  async function save(values: PostValues, next: Status) {
    const payload = { ...values, status: next }
    const result = await runAction(() =>
      postId ? updatePostAction(postId, payload) : createPostAction(payload)
    )
    if (!result) return
    if (result.error !== undefined) {
      toast.error(result.error)
      return
    }

    toast.success(successMessage(values.status, next, !postId))
    // kaydedilen değerler yeni başlangıç olur; sayfada kalınır
    form.reset(payload)
    setSlug(result.slug)
    if (!postId) router.replace(`/admin/posts/${result.id}`)
    else router.refresh()
  }

  // düğmeye göre durum: Yayınla / Taslak olarak kaydet / Güncelle / Taslağa al
  const submitAs = (next: Status) => form.handleSubmit((values) => save(values, next))

  return (
    <form
      onSubmit={submitAs(status)}
      noValidate
      className="grid gap-6 lg:grid-cols-[1fr_20rem]"
    >
      <UnsavedChangesGuard when={isDirty && !isSubmitting} />
      <Card>
        <CardContent>
          <FieldGroup>
            <Controller
              name="title"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="title">Başlık *</FieldLabel>
                  <Input
                    {...field}
                    id="title"
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="excerpt"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="excerpt">Özet *</FieldLabel>
                  <Textarea {...field} id="excerpt" rows={3} aria-invalid={fieldState.invalid} />
                  <FieldDescription>{field.value.length}/300 — yazı listesinde ve arama sonuçlarında görünür</FieldDescription>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
            <Controller
              name="fullText"
              control={form.control}
              render={({ field }) => (
                <Field orientation="horizontal">
                  <Switch
                    id="fullText"
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked)}
                  />
                  <FieldLabel htmlFor="fullText">Tam metni sitede yayımla</FieldLabel>
                </Field>
              )}
            />
            {fullText ? (
              <Controller
                name="content"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel>İçerik *</FieldLabel>
                    <RichTextEditor
                      value={field.value}
                      onChange={field.onChange}
                      invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            ) : (
              <Controller
                name="sourceUrl"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="sourceUrl">Tam metnin dış bağlantısı *</FieldLabel>
                    <Input
                      {...field}
                      id="sourceUrl"
                      placeholder="https://..."
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldDescription>
                      Telif nedeniyle yalnızca özet gösterilir; &quot;Tam metne git&quot; bu adrese
                      yönlendirir (örn. dergi veya Corpus).
                    </FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            )}
          </FieldGroup>
        </CardContent>
      </Card>

      {/* geniş ekranda yan sütun kaydırırken görünür kalır (uzunsa kendi içinde kayar) */}
      <div className="flex flex-col gap-6 lg:sticky lg:top-4 lg:max-h-[calc(100svh-2rem)] lg:self-start lg:overflow-y-auto lg:pb-1 [&>*]:shrink-0">
        <Card>
          <CardHeader>
            <CardTitle>Yayın</CardTitle>
            <CardAction>
              <Badge variant={published ? "default" : "secondary"}>
                {published ? "Yayında" : "Taslak"}
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <div className="flex flex-col gap-2">
                {published ? (
                  <>
                    <Button type="button" onClick={submitAs("PUBLISHED")} disabled={isSubmitting || !isDirty}>
                      Güncelle
                    </Button>
                    <Button type="button" variant="outline" onClick={submitAs("DRAFT")} disabled={isSubmitting}>
                      Yayından kaldır
                    </Button>
                  </>
                ) : (
                  <>
                    <Button type="button" onClick={submitAs("PUBLISHED")} disabled={isSubmitting}>
                      Yayınla
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={submitAs("DRAFT")}
                      disabled={isSubmitting || (Boolean(postId) && !isDirty)}
                    >
                      Taslak olarak kaydet
                    </Button>
                  </>
                )}
                <SaveStatus dirty={isDirty} saving={isSubmitting} isNew={!postId} />
              </div>

              <div className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium">Adres</span>
                {slug ? (
                  <>
                    <code className="rounded bg-muted px-1.5 py-1 text-xs break-all">/yazilar/{slug}</code>
                    {published ? (
                      <a
                        href={`/yazilar/${slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-fit items-center gap-1 text-primary underline-offset-4 hover:underline"
                      >
                        Sitede görüntüle <ExternalLinkIcon className="size-3.5" aria-hidden />
                      </a>
                    ) : (
                      <span className="text-muted-foreground">
                        {everPublished
                          ? "Taslakta: sitede görünmez. Adres yeniden yayınlanınca aynı kalır."
                          : "Taslakta: sitede görünmez. Yayınlanana kadar başlık değişirse adres de değişir."}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-muted-foreground">İlk kayıtta başlıktan oluşturulur.</span>
                )}
              </div>

              <Controller
                name="featured"
                control={form.control}
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <Switch
                      id="featured"
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked)}
                    />
                    <FieldLabel htmlFor="featured">Ana sayfada öne çıkar</FieldLabel>
                  </Field>
                )}
              />
              <Controller
                name="type"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="type">Tür</FieldLabel>
                    <Select items={typeItems} value={field.value} onValueChange={(value) => value && field.onChange(value)}>
                      <SelectTrigger id="type" className="w-full">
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
                  </Field>
                )}
              />
              <Controller
                name="lang"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="lang">Dil</FieldLabel>
                    <Select items={langItems} value={field.value} onValueChange={(value) => value && field.onChange(value)}>
                      <SelectTrigger id="lang" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {langItems.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldDescription>
                      Listede dillere göre ayrılmaz; yalnızca sayfanın dil bilgisi için kullanılır.
                    </FieldDescription>
                  </Field>
                )}
              />
              <Controller
                name="publishedIn"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="publishedIn">Yayımlandığı yer</FieldLabel>
                    <Input
                      {...field}
                      id="publishedIn"
                      placeholder="Dergi, sayı veya sempozyum"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </FieldGroup>
          </CardContent>
        </Card>

        {type === "CEVIRI" && (
          <Card>
            <CardHeader>
              <CardTitle>Çeviri bilgileri</CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <Controller
                  name="originalAuthor"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="originalAuthor">Orijinal yazar *</FieldLabel>
                      <Input {...field} id="originalAuthor" aria-invalid={fieldState.invalid} />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <Controller
                  name="originalTitle"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="originalTitle">Orijinal başlık</FieldLabel>
                      <Input {...field} id="originalTitle" aria-invalid={fieldState.invalid} />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <Controller
                  name="originalLang"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="originalLang">Orijinal dil</FieldLabel>
                      <Input
                        {...field}
                        id="originalLang"
                        placeholder="Fransızca"
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                <Controller
                  name="sourceCitation"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="sourceCitation">Kaynak</FieldLabel>
                      <Textarea
                        {...field}
                        id="sourceCitation"
                        rows={2}
                        placeholder="Orijinal yayın, yıl"
                        aria-invalid={fieldState.invalid}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
                {fullText && (
                  <Controller
                    name="sourceUrl"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="sourceUrl">Kaynak bağlantısı</FieldLabel>
                        <Input
                          {...field}
                          id="sourceUrl"
                          placeholder="https://..."
                          aria-invalid={fieldState.invalid}
                        />
                        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                      </Field>
                    )}
                  />
                )}
              </FieldGroup>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Arama motoru (isteğe bağlı)</CardTitle>
          </CardHeader>
          <CardContent>
            <details className="group">
              <summary className="cursor-pointer text-sm text-muted-foreground">
                Google&apos;da görünümü özelleştir
              </summary>
              <p className="mt-2 mb-4 text-sm text-muted-foreground">
                Boş bırakırsanız yazının başlığı ve özeti otomatik kullanılır.
              </p>
            <FieldGroup>
              <Controller
                name="metaTitle"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="metaTitle">Meta başlık</FieldLabel>
                    <Input {...field} id="metaTitle" aria-invalid={fieldState.invalid} />
                    <FieldDescription>{field.value.length}/60 karakter</FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                name="metaDescription"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="metaDescription">Meta açıklama</FieldLabel>
                    <Textarea {...field} id="metaDescription" rows={3} aria-invalid={fieldState.invalid} />
                    <FieldDescription>{field.value.length}/160 karakter</FieldDescription>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </FieldGroup>
            </details>
          </CardContent>
        </Card>
      </div>
    </form>
  )
}

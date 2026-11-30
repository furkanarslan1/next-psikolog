"use client"

import { useRouter } from "next/navigation"
import * as React from "react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

// Server action'ı çağırır. Action hata fırlatırsa (çoğunlukla oturum süresi dolmuştur;
// requireAdmin hata fırlatır) sessizce başarısız olmak yerine anlaşılır bir bildirim gösterir.
export async function runAction<T>(action: () => Promise<T>): Promise<T | null> {
  try {
    return await action()
  } catch {
    toast.error("Kaydedilemedi. Oturumunuz sona ermiş olabilir.", {
      description: "Yazdıklarınız bu sekmede duruyor. Yeni sekmede giriş yapıp tekrar kaydedin.",
      duration: 15000,
      action: { label: "Giriş yap", onClick: () => window.open("/admin", "_blank") },
    })
    return null
  }
}

// Kaydedilmemiş değişiklik varken sayfadan çıkmayı engeller: sekme kapatma/yenileme için
// tarayıcı uyarısı, site içi bağlantılar için onay penceresi.
export function UnsavedChangesGuard({ when }: { when: boolean }) {
  const router = useRouter()
  const [pendingHref, setPendingHref] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!when) return

    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
    }

    // yakalama aşamasında çalışır: Next.js <Link> tıklamayı işlemeden önce durdurulur
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = (event.target as Element | null)?.closest?.("a[href]")
      if (!(anchor instanceof HTMLAnchorElement)) return
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return
      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (url.pathname === window.location.pathname && url.search === window.location.search) return

      event.preventDefault()
      event.stopPropagation()
      setPendingHref(url.pathname + url.search + url.hash)
    }

    window.addEventListener("beforeunload", onBeforeUnload)
    document.addEventListener("click", onClick, true)
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload)
      document.removeEventListener("click", onClick, true)
    }
  }, [when])

  return (
    <AlertDialog open={pendingHref !== null} onOpenChange={(open) => !open && setPendingHref(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Kaydedilmemiş değişiklikler var</AlertDialogTitle>
          <AlertDialogDescription>
            Sayfadan ayrılırsanız yaptığınız değişiklikler kaybolacak.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Sayfada kal</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              const href = pendingHref
              setPendingHref(null)
              if (href) router.push(href)
            }}
          >
            Değişiklikleri at ve çık
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Formun altındaki kaydet satırı: düğme(ler) ve kayıt durumu
export function SaveStatus({
  dirty,
  saving,
  isNew = false,
}: {
  dirty: boolean
  saving: boolean
  /** henüz hiç kaydedilmemiş kayıt: "kaydedildi" denmez */
  isNew?: boolean
}) {
  const text = saving
    ? "Kaydediliyor…"
    : dirty
      ? isNew
        ? "Henüz kaydedilmedi"
        : "Kaydedilmemiş değişiklikler var"
      : isNew
        ? ""
        : "Tüm değişiklikler kaydedildi"
  if (!text) return null
  return (
    <span className="text-sm text-muted-foreground" aria-live="polite">
      {text}
    </span>
  )
}

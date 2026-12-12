import { toast } from "sonner";
import { openWhatsApp } from "@/lib/whatsapp";

const SITE = "https://www.bengkelstroban.com";

const productUrl = (path: string) => new URL(path, SITE).toString();

/** Native share → clipboard fallback dengan aksi WhatsApp di toast. */
export const shareProduct = async (opts: { path: string; name: string; description?: string | null }) => {
  const { path, name, description } = opts;
  const shareOnWhatsApp = () => openWhatsApp({ text: `${name}\n${productUrl(path)}` });

  if (navigator.share) {
    try {
      await navigator.share({ title: name, text: description ?? name, url: productUrl(path) });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }

  try {
    await navigator.clipboard.writeText(productUrl(path));
    toast.success("Link produk disalin", { action: { label: "Bagikan WA", onClick: shareOnWhatsApp } });
  } catch {
    toast.error("Link produk belum bisa disalin", { action: { label: "Bagikan WA", onClick: shareOnWhatsApp } });
  }
};

export const shareProductViaEmail = (opts: { path: string; name: string; description?: string | null }) => {
  const subject = encodeURIComponent(`${opts.name} | Sahabat Stroban Service`);
  const body = encodeURIComponent(`${opts.description ?? opts.name}\n\n${productUrl(opts.path)}`);
  window.location.href = `mailto:?subject=${subject}&body=${body}`;
};

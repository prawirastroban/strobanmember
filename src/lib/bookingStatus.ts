// Canonical booking status flow + UI metadata (red theme).
// Single source of truth for labels, descriptions, and colors.

export type BookingStatus =
  | "pending"
  | "waiting_confirmation"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled"
  // Legacy values still present in DB rows; mapped to display only.
  | "checked_in"
  | "finishing"
  | "ready"
  | "installed";

export interface BookingStatusMeta {
  label: string;
  description: string;
  /** Tailwind classes for badge background + text + border (red theme accents). */
  badgeClass: string;
  /** Step index for progress (0..4). null = cancelled / unknown. */
  step: number | null;
}

export const BOOKING_STATUS_META: Record<BookingStatus, BookingStatusMeta> = {
  pending: {
    label: "Menunggu konfirmasi",
    description: "Booking diterima, menunggu konfirmasi staff.",
    badgeClass: "bg-muted text-muted-foreground border-border",
    step: 0,
  },
  waiting_confirmation: {
    label: "Menunggu konfirmasi",
    description: "Booking diterima, menunggu konfirmasi staff.",
    badgeClass: "bg-primary/15 text-primary border-primary/30",
    step: 0,
  },
  confirmed: {
    label: "Dikonfirmasi",
    description: "Bengkel telah mengonfirmasi booking Anda.",
    badgeClass: "bg-primary/15 text-primary border-primary/30",
    step: 1,
  },
  in_progress: {
    label: "Sedang dikerjakan",
    description: "Kendaraan Anda sedang diservis oleh teknisi kami.",
    badgeClass: "bg-primary/20 text-primary border-primary/40",
    step: 3,
  },
  completed: {
    label: "Selesai",
    description: "Servis telah selesai. Terima kasih sudah memilih kami!",
    badgeClass: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
    step: 4,
  },
  cancelled: {
    label: "Dibatalkan",
    description: "Booking ini telah dibatalkan.",
    badgeClass: "bg-destructive/15 text-destructive border-destructive/30",
    step: null,
  },
  // Legacy fallbacks
  checked_in: {
    label: "Mobil sudah tiba",
    description: "Kendaraan sudah check-in di bengkel.",
    badgeClass: "bg-primary/15 text-primary border-primary/30",
    step: 2,
  },
  finishing: {
    label: "Tahap akhir",
    description: "Tahap akhir penyelesaian servis.",
    badgeClass: "bg-primary/20 text-primary border-primary/40",
    step: 3,
  },
  ready: {
    label: "Siap diambil",
    description: "Pesanan siap untuk dipasang/diambil.",
    badgeClass: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
    step: 3,
  },
  installed: {
    label: "Terpasang",
    description: "Telah terpasang pada kendaraan Anda.",
    badgeClass: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
    step: 4,
  },
};

export const CANONICAL_STATUSES: BookingStatus[] = [
  "pending",
  "confirmed",
  "checked_in",
  "in_progress",
  "completed",
  "cancelled",
];

export function getBookingStatusMeta(status: string): BookingStatusMeta {
  return (
    BOOKING_STATUS_META[status as BookingStatus] ?? {
      label: status,
      description: "",
      badgeClass: "bg-muted text-muted-foreground border-border",
      step: null,
    }
  );
}

/** Allowed forward transitions (excluding cancel which is allowed from any non-terminal). */
const FORWARD: Record<string, BookingStatus[]> = {
  pending: ["confirmed"],
  waiting_confirmation: ["confirmed"],
  confirmed: ["checked_in", "in_progress"],
  checked_in: ["in_progress"],
  in_progress: ["completed"],
};

export const STAGES = ["Konfirmasi", "Dikerjakan", "Siap", "Selesai"];

export function stageIndex(status: string): number {
  const meta = getBookingStatusMeta(status);
  if (meta.step === null) return -1;
  // Pesanan.tsx stageOf logic:
  // completed (step 4) -> 3
  // ready (step 3) -> 2
  // checked_in (step 2), in_progress (step 3), finishing (step 3) -> 1
  // others (step 0, 1) -> 0
  if (status === "completed") return 3;
  if (status === "ready") return 2;
  if (["checked_in", "in_progress", "finishing"].includes(status)) return 1;
  return 0;
}

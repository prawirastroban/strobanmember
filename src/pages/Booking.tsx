import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  ArrowLeft, ArrowRight, Check, Clock, Loader2, Search, ShieldAlert,
  Wrench, Car, CalendarDays, Tag, Plus, Info,
  ChevronDown, HelpCircle, Receipt, StickyNote, X,
} from "lucide-react";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import Navbar from "@/components/Navbar";
import { PageLoader } from "@/components/ui/PageLoader";
import RedemptionCodeInput from "@/components/booking/RedemptionCodeInput";
import CashbackUsageInput from "@/components/booking/CashbackUsageInput";
import { cashbackErrorMessage } from "@/lib/cashbackRules";

import PickupLocationSection, { buildInitialPickupValue, type PickupValue } from "@/components/booking/PickupLocationSection";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useUserVerification } from "@/hooks/useUserVerification";
import { filterFutureSlots, isSameLocalDay, TIME_SLOTS, TIME_TICK_MS } from "@/lib/timeSlots";
import { cn } from "@/lib/utils";
import { fetchBranchesWithGeo, type BranchGeo } from "@/lib/geoUtils";
import { findNextAvailableSlot, useSlotAvailability } from "@/hooks/useSlotAvailability";
import { useBookingServices, type BookingService } from "@/hooks/useBookingServices";
import { useCart } from "@/contexts/CartContext";
import { ScrollHintRow } from "@/components/ui/scroll-hint-row";

type ServiceItem = BookingService;
interface VehicleRow {
  id: string;
  brand: string;
  model: string;
  year: number | null;
  license_plate: string;
  is_default: boolean;
}
interface RedemptionData {
  id: string;
  redemption_code: string;
  discount_type: string;
  discount_value: number;
  max_discount_amount?: number | null;
  reward_name: string;
  expires_at: string;
  source?: "reward" | "promo" | "referral" | "referral_code";
  reward_mode?: "discount" | "cashback";
  cashback_max_amount?: number | null;
  cashback_validity_days?: number | null;
}

const DEFAULT_BRANCH = "bandung";
const SERVICE_CATEGORY_LABELS: Record<string, string> = {
  maintenance: "Servis",
  tires: "Ban",
  electrical: "Kelistrikan",
  ac: "AC",
  body: "Bodi",
  engine: "Mesin",
  detailing: "Perawatan bodi",
  "paket-ganti-oli": "Ganti oli",
  "promo-spesial": "Promo",
  "flash-sale": "Promo",
  spooring: "Spooring",
};

const formatServiceCategory = (category: string) =>
  SERVICE_CATEGORY_LABELS[category.toLowerCase()] ??
  category.replace(/[-_]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatIDR = (n: number) => {
  if (!n || n <= 0) return "Gratis";
  return new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", minimumFractionDigits: 0,
  }).format(n);
};

const Booking = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { isVerified } = useUserVerification();
  const cart = useCart();

  // ───────── URL pre-selection (from /home hero form) ─────────
  const preService = searchParams.get("service");
  const preCarType = searchParams.get("carType");
  const fromCart = searchParams.get("cart") === "1";

  // Fallback to hero session prefs (set by MobileHero / HeroBookingForm) so
  // user's chosen Jadwal & Cabang stays in sync — even when navigating via
  // catalog/cart where URL params are absent.
  const heroPrefs = (() => {
    try {
      const raw = sessionStorage.getItem("hero-booking-prefs");
      return raw ? (JSON.parse(raw) as { branch?: string; date?: string; time?: string; vehicle?: string }) : {};
    } catch {
      return {};
    }
  })();
  const preDate = searchParams.get("date") ?? heroPrefs.date ?? null;
  const preTime = searchParams.get("time") ?? heroPrefs.time ?? null;
  const preBranch = searchParams.get("branch") ?? heroPrefs.branch ?? null;
  const preVehicle = searchParams.get("vehicle") ?? heroPrefs.vehicle ?? null;

  // ───────── Data ─────────
  const { services, loading: servicesLoading, promoLabel } = useBookingServices();
  const [vehicles, setVehicles] = useState<VehicleRow[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);

  // ───────── Selections ─────────
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(
    preService
      ? [preService]
      : fromCart || cart.items.length > 0
        ? cart.items.map((i) => i.id)
        : []
  );
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(preVehicle);
  const [carType, setCarType] = useState(preCarType || "");
  const [carPlate, setCarPlate] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(() => {
    if (!preDate) return undefined;
    const d = new Date(preDate);
    return isNaN(d.getTime()) ? undefined : d;
  });
  const [selectedTime, setSelectedTime] = useState<string | null>(preTime || null);
  const [selectedBranchId, setSelectedBranchId] = useState<string>(
    (() => {
      if (!preBranch) return DEFAULT_BRANCH;
      const norm = preBranch.toLowerCase().trim();
      // Cocokkan ke slug (DB-aware) — diperbaiki lagi setelah branches dimuat.
      return norm || DEFAULT_BRANCH;
    })()
  );
  const [customerNotes, setCustomerNotes] = useState<string>("");
  const [pickup, setPickup] = useState<PickupValue>(buildInitialPickupValue());
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [findingNextSlot, setFindingNextSlot] = useState(false);
  const [branchPreferenceReady, setBranchPreferenceReady] = useState(false);
  const branchSelectionTouched = useRef(false);

  // Branches dari DB (sinkron dengan /dashboard/branches)
  const [branchList, setBranchList] = useState<BranchGeo[]>([]);
  useEffect(() => {
    let active = true;
    const loadBranchesAndPreference = async () => {
      try {
        const rows = await fetchBranchesWithGeo();
        let lastBookedBranch: BranchGeo | undefined;
        if (user?.id && !preBranch) {
          const { data, error } = await supabase
            .from("bookings")
            .select("branch")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(20);
          if (error) {
            console.error("Failed to load last booking branch", error);
            toast.error("Cabang terakhir belum dapat dimuat. Silakan pilih cabang.");
          } else {
            lastBookedBranch = (data ?? [])
              .map((booking) => {
                const normalized = booking.branch?.trim().toLowerCase();
                return rows.find(
                  (branch) =>
                    branch.slug.toLowerCase() === normalized ||
                    branch.name.toLowerCase() === normalized,
                );
              })
              .find((branch): branch is BranchGeo => !!branch);
          }
        }
        if (!active) return;

        setBranchList(rows);
        const normalizedPreBranch = preBranch?.trim().toLowerCase();
        const requestedBranch = rows.find(
          (branch) =>
            branch.slug.toLowerCase() === normalizedPreBranch ||
            branch.name.toLowerCase() === normalizedPreBranch,
        );
        const preferredBranch =
          requestedBranch ??
          lastBookedBranch ??
          rows.find((branch) => branch.slug === DEFAULT_BRANCH) ??
          rows[0];
        if (preferredBranch && !branchSelectionTouched.current) {
          setSelectedBranchId(preferredBranch.slug);
        }
      } catch (error) {
        if (!active) return;
        console.error("Failed to load booking branches", error);
        toast.error("Cabang belum dapat dimuat. Silakan pilih lagi.");
      } finally {
        if (active) setBranchPreferenceReady(true);
      }
    };

    void loadBranchesAndPreference();
    return () => {
      active = false;
    };
  }, [user?.id, preBranch]);

  // ───────── UI ─────────
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [now, setNow] = useState(new Date());
  const [appliedRedemption, setAppliedRedemption] = useState<RedemptionData | null>(null);
  const [cashbackToUse, setCashbackToUse] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFullCatalog, setShowFullCatalog] = useState(false);
  const [infoService, setInfoService] = useState<ServiceItem | null>(null);

  // ───────── Collapse state (auto-collapse when satisfied; user can re-open) ─────────
  // Services panel selalu terbuka (tidak bisa di-collapse) sesuai permintaan UX.
  const openServices = true;
  const [openVehicle, setOpenVehicle] = useState(true);
  const [openSchedule, setOpenSchedule] = useState(true);
  const [openBranch, setOpenBranch]     = useState(!preBranch);

  // ───────── Effects: live clock ─────────
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), TIME_TICK_MS);
    return () => clearInterval(t);
  }, []);

  // ───────── Validate & reveal pre-selected service ─────────
  // Saat services selesai dimuat, pastikan layanan yang dipre-select via
  // ?service=<id> benar-benar ada. Jika tidak, beri tahu user. Juga reset
  // filter kategori ke "all" supaya layanan tersebut pasti terlihat di list.
  useEffect(() => {
    if (servicesLoading || !preService) return;
    const found = services.find(
      (s) => s.id === preService || (s as any).booking_service_id === preService
    );
    if (!found) {
      toast.error("Layanan yang dipilih tidak tersedia. Silakan pilih ulang.");
      setSelectedServiceIds([]);
      return;
    }
    setSelectedCategory("all");
    // Pastikan ID benar-benar ada di state, dan buang ID URL yang mungkin
    // berbeda (mis. booking_service_id) agar tidak ada ID "hantu".
    setSelectedServiceIds((prev) => {
      const cleaned = prev.filter((id) => id !== preService && id !== found.id);
      return [found.id, ...cleaned];
    });
    // Scroll halus ke kartu layanan terpilih agar user lihat tanda checklist
    requestAnimationFrame(() => {
      const el = document.querySelector(`[data-service-id="${found.id}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, [servicesLoading, services, preService]);

  const [cartSelectionReady, setCartSelectionReady] = useState(false);
  useEffect(() => {
    if (!cart.synced || cartSelectionReady) return;
    setCartSelectionReady(true);
    if (!preService) setSelectedServiceIds(cart.items.map((item) => item.id));
  }, [cart.synced, cart.items, preService, cartSelectionReady]);

  // ───────── Sync booking selections ⇄ global cart ─────────
  // Whenever the user picks/unpicks services in the booking page, mirror that
  // into the cart so the floating "Pesanan" pill survives navigation away.
  useEffect(() => {
    if (servicesLoading || !cart.synced || !cartSelectionReady) return;
    const currentIds = cart.items.map((item) => item.id);
    if (currentIds.length === selectedServiceIds.length && currentIds.every((id) => selectedServiceIds.includes(id))) return;
    const items = selectedServiceIds
      .map((id) => services.find((s) => s.id === id))
      .filter((s): s is ServiceItem => !!s)
      .map((s) => ({
        id: s.id,
        name: s.name,
        price: s.price,
        duration: s.duration,
        category: s.category,
        // Pertahankan jumlah yang sudah diatur user di popup keranjang
        qty: cart.items.find((i) => i.id === s.id)?.qty ?? 1,
      }));
    cart.setItems(items);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedServiceIds, services, servicesLoading, cart.synced, cart.items, cart.setItems, cartSelectionReady]);

  // ───────── Load user vehicles ─────────
  useEffect(() => {
    if (!user) { setVehiclesLoading(false); return; }
    let alive = true;
    (async () => {
      const { data } = await supabase
        .from("vehicles")
        .select("id,brand,model,year,license_plate,is_default")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false });
      if (!alive) return;
      const list = (data || []) as VehicleRow[];
      setVehicles(list);
      // auto-pick: URL pre-selection wins, else default vehicle, else first
      const fromUrl = preVehicle ? list.find((v) => v.id === preVehicle) : null;
      const pick = fromUrl || list.find((v) => v.is_default) || list[0];
      if (pick) {
        setSelectedVehicleId(pick.id);
        setCarType(`${pick.brand} ${pick.model}${pick.year ? ` (${pick.year})` : ""}`);
        setCarPlate(pick.license_plate);
      }
      setVehiclesLoading(false);
    })();
    return () => { alive = false; };
  }, [user, preVehicle]);

  // ───────── Derived ─────────
  const categories = useMemo(() => {
    const set = new Set<string>();
    services.forEach((s) => set.add(s.category));
    return ["all", ...Array.from(set)];
  }, [services]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = services.filter((s) => {
      const okCat = selectedCategory === "all" || s.category === selectedCategory;
      const okQ = !q || s.name.toLowerCase().includes(q) ||
        (s.description || "").toLowerCase().includes(q);
      return okCat && okQ;
    });
    // Tampilkan layanan yang sudah dipilih user di paling depan (paling kiri)
    if (selectedServiceIds.length === 0) return list;
    const selectedSet = new Set(selectedServiceIds);
    const selectedFirst = list.filter((s) => selectedSet.has(s.id));
    const rest = list.filter((s) => !selectedSet.has(s.id));
    return [...selectedFirst, ...rest];
  }, [services, searchQuery, selectedCategory, selectedServiceIds]);

  const selectedServices = useMemo(
    () => selectedServiceIds
      .map((id) => services.find((s) => s.id === id))
      .filter((s): s is ServiceItem => !!s),
    [services, selectedServiceIds]
  );

  // Jumlah per layanan berasal dari keranjang (popup Keranjang Servis)
  const qtyOf = useCallback(
    (id: string) => cart.items.find((i) => i.id === id)?.qty ?? 1,
    [cart.items]
  );

  const totalDuration = useMemo(
    () => selectedServices.reduce((sum, s) => sum + (s.duration || 0) * qtyOf(s.id), 0),
    [selectedServices, qtyOf]
  );

  const priceInfo = useMemo(() => {
    const original = selectedServices.reduce((sum, s) => sum + s.price * qtyOf(s.id), 0);
    if (original === 0) return { original: 0, final: 0, discount: 0 };
    // Cashback-mode promo TIDAK mengurangi harga sekarang
    if (!appliedRedemption || appliedRedemption.reward_mode === "cashback") {
      return { original, final: original, discount: 0 };
    }
    let discount = 0;
    if (appliedRedemption.discount_type === "percentage") {
      discount = original * (appliedRedemption.discount_value / 100);
      const cap = Number(appliedRedemption.max_discount_amount) || 0;
      if (cap > 0) discount = Math.min(discount, cap);
    } else {
      discount = Math.min(appliedRedemption.discount_value, original);
    }
    return { original, final: Math.max(0, original - discount), discount };
  }, [selectedServices, appliedRedemption, qtyOf]);

  const availableSlots = useMemo(
    () => filterFutureSlots(TIME_SLOTS, selectedDate ?? null, now),
    [selectedDate, now]
  );

  // Capacity per branch+date (realtime)
  const { slots: slotInfo, loading: slotLoading, error: slotError, refresh: refreshSlotAvailability } = useSlotAvailability(
    selectedBranchId ?? null,
    selectedDate ?? null,
    TIME_SLOTS
  );

  useEffect(() => {
    if (preDate || preTime || selectedDate || selectedTime || !selectedBranchId || !branchPreferenceReady) return;
    let active = true;
    setFindingNextSlot(true);
    void findNextAvailableSlot(selectedBranchId, TIME_SLOTS)
      .then((slot) => {
        if (!active) return;
        if (!slot) {
          toast.info("Jadwal terdekat belum tersedia. Silakan pilih tanggal lain.");
          return;
        }
        const [year, month, day] = slot.date.split("-").map(Number);
        setSelectedDate(new Date(year, month - 1, day));
        setSelectedTime(slot.time);
      })
      .catch(() => {
        if (active) toast.error("Jadwal terdekat belum dapat dimuat. Pilih tanggal secara manual.");
      })
      .finally(() => {
        if (active) setFindingNextSlot(false);
      });

    return () => {
      active = false;
      setFindingNextSlot(false);
    };
  }, [preDate, preTime, selectedBranchId, selectedDate, selectedTime, branchPreferenceReady]);

  // Drop selectedTime if it falls out of available list
  useEffect(() => {
    if (selectedTime && !availableSlots.includes(selectedTime)) setSelectedTime(null);
  }, [availableSlots, selectedTime]);

  // Drop selectedTime if it became full/closed
  useEffect(() => {
    if (!selectedTime) return;
    const info = slotInfo[selectedTime];
    if (info && info.status !== "available") {
      setSelectedTime(null);
      toast.error(`Slot ${selectedTime} sudah ${info.status === "full" ? "penuh" : "ditutup"}.`);
    }
  }, [slotInfo, selectedTime]);

  const hasService = selectedServices.length > 0;
  const hasVehicle = !!carType.trim() && !!carPlate.trim();
  const hasSchedule = !!selectedDate
    && !!selectedTime
    && !slotLoading
    && !slotError
    && availableSlots.includes(selectedTime)
    && slotInfo[selectedTime]?.status === "available";
  const hasBranch = !!selectedBranchId && branchPreferenceReady;
  const hasPickupOK = pickup.serviceLocation === "workshop" || pickup.isValid;
  const isComplete = hasService && hasVehicle && hasSchedule && hasBranch && hasPickupOK;
  const canContinueStepOne = hasService && hasVehicle && !vehiclesLoading;
  const canContinueStepTwo = hasSchedule && hasBranch && hasPickupOK;
  const pickupTotalFee = pickup.pickupFee + pickup.returnFee;

  const selectedBranch = useMemo(
    () =>
      branchList.find((b) => b.slug === selectedBranchId) ??
      branchList[0] ?? { id: "", slug: selectedBranchId, name: selectedBranchId, address: "", lat: 0, lng: 0 },
    [selectedBranchId, branchList],
  );

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) || null,
    [vehicles, selectedVehicleId]
  );

  // B1: arah animasi pindah langkah (maju masuk dari kanan, mundur dari kiri).
  const [stepDir, setStepDir] = useState<"fwd" | "back" | null>(null);
  const moveToStep = (nextStep: 1 | 2 | 3) => {
    setStepDir(nextStep > step ? "fwd" : "back");
    setStep(nextStep);
    if (nextStep === 2) setOpenSchedule(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ───────── Auto-collapse when each section is satisfied ─────────
  // Catatan: services tidak ikut auto-collapse — selalu tampil.
  useEffect(() => { if (hasVehicle) setOpenVehicle(false); }, [hasVehicle]);
  useEffect(() => {
    if (hasSchedule && step !== 2) setOpenSchedule(false);
  }, [hasSchedule, step]);
  useEffect(() => { if (hasBranch && preBranch) setOpenBranch(false); }, [hasBranch, preBranch]);

  // ───────── Helpers ─────────
  const toggleService = (id: string) =>
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  const pickVehicle = (v: VehicleRow) => {
    setSelectedVehicleId(v.id);
    setCarType(`${v.brand} ${v.model}${v.year ? ` (${v.year})` : ""}`);
    setCarPlate(v.license_plate);
  };

  const submitBooking = async () => {
    if (!user) { toast.error("Silakan masuk dulu"); return; }
    if (isVerified === false) { toast.error("Akun belum diverifikasi"); return; }
    if (!isComplete) {
      toast.error(
        pickup.serviceLocation === "pickup" && !pickup.isValid
          ? "Lengkapi alamat & jarak pick-up (sesuai batas area)"
          : "Lengkapi semua data dulu"
      );
      return;
    }

    setIsSubmitting(true);
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("id", user.id)
      .maybeSingle();

    const combinedName = selectedServices.map((s) => s.name).join(" + ");
    const combinedType = selectedServiceIds.join(",");

    const { data: booking, error } = await supabase
      .from("bookings")
      .insert({
        user_id: user.id,
        created_by: user.id,
        booking_source: 'self_booking',
        vehicle_id: selectedVehicleId,
        customer_name: profile?.full_name || user.email?.split("@")[0] || "Customer",
        customer_email: user.email || "",
        customer_phone: profile?.phone || "",
        service_type: combinedType,
        service_name: combinedName,
        service_ids: selectedServices.map((s) => s.id),
        service_quantities: selectedServices.map((s) => qtyOf(s.id)),

        // Harga penuh; potongan saldo cashback diterapkan server setelah validasi aturan.
        service_price: Math.max(0, priceInfo.final + pickupTotalFee),

        service_duration: totalDuration || 60,
        original_service_price: priceInfo.original + pickupTotalFee,
        discount_amount: priceInfo.discount,
        discount_code: appliedRedemption?.redemption_code ?? null,
        discount_label: appliedRedemption?.reward_name ?? null,
        discount_source: appliedRedemption?.source ?? null,
        promo_claim_id: appliedRedemption?.source === "promo" ? appliedRedemption.id : null,
        booking_date: format(selectedDate!, "yyyy-MM-dd"),
        booking_time: selectedTime!,
        status: "waiting_confirmation",
        payment_status: "unpaid",
        payment_method: null,
        car_type: carType.trim(),
        car_plate_number: carPlate.trim(),
        branch: selectedBranchId,
        customer_notes: customerNotes.trim() || null,
        service_location: pickup.serviceLocation,
        pickup_address: pickup.serviceLocation === "pickup" ? pickup.address.trim() : null,
        pickup_distance_km: pickup.serviceLocation === "pickup" ? parseFloat(pickup.distanceKm) : null,
        pickup_fee: pickup.pickupFee,
        pickup_return: pickup.withReturn,
        pickup_return_fee: pickup.returnFee,
        pickup_lat: pickup.serviceLocation === "pickup" ? pickup.lat ?? null : null,
        pickup_lng: pickup.serviceLocation === "pickup" ? pickup.lng ?? null : null,
        pickup_accuracy_m: pickup.serviceLocation === "pickup" ? pickup.accuracyM ?? null : null,
        pickup_source: pickup.serviceLocation === "pickup" ? pickup.source ?? null : null,
        pickup_nearest_branch_id: pickup.serviceLocation === "pickup" ? pickup.nearestBranchId ?? null : null,
      })
      .select("id")
      .single();

    if (error || !booking) {
      setIsSubmitting(false);
      toast.error("Gagal membuat booking", {
        description: error?.message?.replace(/^(PRICE|SLOT|VOUCHER|BOOKING_GUARD):\s*/, ""),
      });
      return;
    }

    if (appliedRedemption) {
      try {
        if (appliedRedemption.source === "referral_code") {
          const { data: rr } = await supabase.rpc("redeem_referral_code", {
            _booking_id: booking.id,
            _code: appliedRedemption.redemption_code,
          });
          const res = (rr ?? {}) as { success?: boolean };
          if (!res.success) {
            toast.warning("Kode undangan tidak dipakai", {
              description: "Diskon kode undangan tidak dapat diterapkan untuk akun Anda.",
            });
          }
        } else if (appliedRedemption.source === "referral") {
          await supabase.rpc("redeem_referral_voucher", {
            _booking_id: booking.id,
            _code: appliedRedemption.redemption_code,
          });
        } else if (appliedRedemption.source === "promo") {
          await supabase
            .from("promo_claims")
            .update({ status: "used", used_at: new Date().toISOString() })
            .eq("id", appliedRedemption.id);
        } else {
          await supabase
            .from("reward_redemptions")
            .update({ status: "used", used_at: new Date().toISOString() })
            .eq("id", appliedRedemption.id);
        }
      } catch (e) {
        console.error("Voucher consume error:", e);
      }
    }

    // Pakai saldo cashback — server yang memvalidasi aturan & memotong harga.
    if (cashbackToUse > 0) {
      const { data: rpcData, error: rpcErr } = await supabase.rpc("apply_cashback_to_booking", {
        _booking_id: booking.id,
        _amount: cashbackToUse,
      });
      const r = rpcData as
        | { success?: boolean; error?: string; max?: number; min_transaction?: number }
        | null;
      if (rpcErr || !r?.success) {
        toast.warning("Saldo cashback tidak dipakai", {
          description: rpcErr
            ? rpcErr.message
            : cashbackErrorMessage(r?.error, { max: r?.max, min_transaction: r?.min_transaction }),
        });
      }
    }


    setIsSubmitting(false);
    // Booking submitted — clear the floating cart so the pill goes away.
    cart.clear();
    toast.success("Pesanan terkirim — menunggu konfirmasi admin");
    navigate(`/my-booking/${booking.id}`);
  };

  // ───────── Render ─────────
  return (
    <div className="min-h-screen bg-[#F2F3F5] dark:bg-background flex flex-col pb-32">
      <Navbar redHeader={false} hideMobileHeader />
      <div aria-hidden className="h-[calc(120px+env(safe-area-inset-top))] shrink-0 lg:hidden" />

      {isVerified === false && (
        <div className="container mx-auto px-4 pt-3">
          <Alert className="border-destructive/40 bg-destructive/10">
            <ShieldAlert className="h-4 w-4 text-destructive" />
            <AlertDescription className="text-destructive text-xs">
              Akun Anda menunggu verifikasi admin. Booking belum dapat dilakukan.
            </AlertDescription>
          </Alert>
        </div>
      )}

      <main
        data-step-dir={stepDir ?? undefined}
        className={cn(
          "container mx-auto px-5 py-4 md:py-6 grid grid-cols-1 gap-2 transition-all",
          openServices ? "lg:grid-cols-3 lg:gap-6" : "lg:grid-cols-1 lg:max-w-2xl"
        )}
      >
        <h1 className="sr-only">Booking Servis Bengkel Mobil Stroban</h1>
        <div data-booking-mobile-header style={{ boxShadow: "var(--home-header-edge-shadow)" }} className="fixed inset-x-0 top-0 z-50 min-h-[calc(120px+env(safe-area-inset-top))] rounded-b-[22px] border-b border-border/35 bg-background px-4 pb-4 pt-[calc(1rem+env(safe-area-inset-top))] text-foreground lg:hidden">
          <div className="flex items-center gap-3">
            {step === 1 ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Kembali ke beranda"
                onClick={() => navigate("/")}
                className="h-11 w-11 shrink-0 rounded-2xl bg-muted text-foreground hover:bg-muted-foreground/15 active:bg-muted-foreground/30"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
            ) : (
              <span aria-hidden className="h-11 w-11 shrink-0" />
            )}
            <h2 className="text-title-lg font-bold text-foreground">Booking servis</h2>
          </div>
          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Progres booking"
            aria-valuemin={1}
            aria-valuemax={3}
            aria-valuenow={step}
          >
            <span
              className="booking-progress-fill block h-full rounded-full bg-primary"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1 text-center text-small font-medium text-muted-foreground">
            <span className={cn("whitespace-nowrap", step === 1 && "text-foreground")}>Layanan</span>
            <span className={cn("whitespace-nowrap", step === 2 && "text-foreground")}>Jadwal</span>
            <span className={cn("whitespace-nowrap", step === 3 && "text-foreground")}>Ringkasan</span>
          </div>
        </div>
        {/* ───────── Left: Services ───────── */}
        <section className={cn("booking-step", openServices ? "space-y-3 lg:col-span-2" : "", step !== 1 && "hidden lg:block")}>
          {openServices && (
          <div className="rounded-2xl border border-border/70 bg-card p-3 space-y-3 animate-in fade-in slide-in-from-top-1 duration-200">
            {selectedServiceIds.length > 0 && !showFullCatalog ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-small font-bold tracking-tight">Layanan Dipilih</h2>
                  <span className="text-small text-muted-foreground">
                    {selectedServiceIds.length} layanan
                  </span>
                </div>
                <div className="-mb-2">
                  <AnimatePresence initial={false}>
                  {selectedServices.map((s, idx) => (
                    <motion.div
                      key={s.id}
                      layout="position"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                    <div
                      data-service-id={s.id}
                      className="relative mb-2 flex items-center gap-3 rounded-xl border border-[#E5E7EB] dark:border-border/70 bg-white dark:bg-muted/30 p-3"
                    >
                      <div className="h-9 w-9 rounded-xl bg-[#1A1D23] text-white flex items-center justify-center shrink-0">
                        <span className="text-small font-bold">{idx + 1}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-small text-foreground leading-tight line-clamp-1">
                          {s.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-1 text-small text-muted-foreground">
                          {s.duration > 0 && (
                            <span className="flex items-center gap-1 text-small">
                              <Clock className="h-3 w-3" /> {s.duration} menit
                            </span>
                          )}
                          <span>•</span>
                          <span className="font-medium text-[#1A1D23] dark:text-foreground">{formatIDR(s.price)}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleService(s.id)}
                        className="shrink-0 h-8 w-8 rounded-full bg-[#F1F2F4] dark:bg-muted hover:bg-destructive/10 hover:text-destructive text-muted-foreground flex items-center justify-center transition-colors"
                        aria-label={`Hapus ${s.name}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    </motion.div>
                  ))}
                  </AnimatePresence>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFullCatalog(true)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 py-2.5 text-small font-semibold text-primary transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  Ganti / Tambah Layanan
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <label className="field-wrap relative flex h-[3.125rem] flex-1 items-center rounded-full bg-[#F1F2F4] dark:bg-muted px-4">
                    <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari layanan…"
                      aria-label="Cari layanan"
                      className="input-plain flex h-full w-full min-w-0 rounded-md border-0 bg-transparent py-2 pl-7 pr-3 text-body-lg placeholder:text-muted-foreground focus-visible:ring-0"
                    />
                  </label>
                  <ScrollHintRow className="flex gap-1.5 overflow-x-auto scrollbar-hide">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={cn(
                          "px-3 h-9 rounded-full text-xs font-medium whitespace-nowrap capitalize transition-all flex-shrink-0",
                          selectedCategory === cat
                            ? "bg-[#1A1D23] text-white"
                            : "bg-[#F1F2F4] dark:bg-muted text-muted-foreground"
                        )}
                      >
                        {cat === "all" ? "Semua" : formatServiceCategory(cat)}
                      </button>
                    ))}
                  </ScrollHintRow>
                </div>

                {selectedServiceIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowFullCatalog(false)}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-border/70 bg-[#F1F2F4] dark:bg-muted hover:bg-[#E3E5E9] dark:hover:bg-muted/80 py-2 text-small font-medium text-muted-foreground transition-colors"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Lihat pilihan
                  </button>
                )}

                {servicesLoading ? (
                  <PageLoader />
                ) : filteredServices.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">Tidak ada layanan.</p>
                ) : (
                  <ScrollHintRow className="flex gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1 pb-1 snap-x snap-mandatory md:grid md:grid-cols-3 md:overflow-visible md:snap-none md:mx-0 md:px-0">
                    {filteredServices.map((s) => {
                      const isSel = selectedServiceIds.includes(s.id);
                      const idx = selectedServiceIds.indexOf(s.id);
                      return (
                        <div
                          key={s.id}
                          data-service-id={s.id}
                          className={cn(
                            "relative rounded-2xl border bg-card transition-all overflow-hidden shrink-0 w-[160px] snap-start md:w-auto",
                            isSel
                              ? "border-[#1A1D23] dark:border-foreground/40 bg-[#F1F2F4] dark:bg-muted"
                              : "border-border/70"
                          )}
                        >
                          {/* Marketing badge "POPULER" only — custom badge text dihilangkan */}
                          {s.is_popular && (
                            <div className="absolute top-1.5 left-1.5 z-10">
                              <span className="text-caption font-bold px-1.5 py-0.5 rounded-full bg-white dark:bg-card text-[#D60000] shadow-sm">
                                Populer
                              </span>
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); setInfoService(s); }}
                            className="absolute top-1.5 right-1.5 h-7 w-7 rounded-full bg-white dark:bg-muted flex items-center justify-center text-muted-foreground active:scale-90 transition z-10"
                            aria-label="Info layanan"
                          >
                            <Info className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleService(s.id)}
                            className="w-full text-left p-3 active:scale-[0.98] transition-transform"
                          >
                            <div className={cn(
                              "h-9 w-9 rounded-xl flex items-center justify-center mb-2 transition-colors",
                              isSel ? "bg-[#1A1D23] text-white" : "bg-[#F1F2F4] dark:bg-muted text-[#1A1D23] dark:text-foreground"
                            )}>
                              {isSel ? (
                                <span className="text-small font-bold">{idx + 1}</span>
                              ) : (
                                <Wrench className="h-4 w-4" />
                              )}
                            </div>
                            <h3
                              title={s.name}
                              className="font-semibold text-small leading-tight line-clamp-1 mb-1.5 pr-6 min-h-[1rem]"
                            >
                              {s.name}
                            </h3>
                            {s.duration > 0 && (
                              <div className="flex items-center gap-1 text-small text-muted-foreground mb-1.5">
                                <Clock className="h-3 w-3" /> {s.duration} menit
                              </div>
                            )}
                            <div className="flex items-center justify-between pt-1.5 border-t border-border/50">
                              <span className="text-small font-bold text-[#1A1D23] dark:text-foreground truncate">
                                {formatIDR(s.price)}
                              </span>
                              {isSel && (
                                <span className="h-5 w-5 rounded-full bg-[#1A1D23] text-white flex items-center justify-center flex-shrink-0">
                                  <Check className="h-3 w-3" />
                                </span>
                              )}
                            </div>
                          </button>
                        </div>
                      );
                    })}
                  </ScrollHintRow>
                )}
              </div>
            )}
          </div>
          )}
        </section>

        {/* ───────── Right: Vehicle + Schedule + Summary ───────── */}
        <aside
          className={cn(
            "space-y-2",
            (openVehicle || openSchedule) && "[&>div]:!mt-4"
          )}
        >
          {/* Vehicle */}
          <div className={cn(step !== 1 && "hidden lg:block")}>
          {hasVehicle && selectedVehicle && (
            <CollapsedRow
              icon={Car}
              label="Kendaraan"
              summary={`${selectedVehicle.brand} ${selectedVehicle.model}`}
              detail={selectedVehicle.license_plate}
              isOpen={openVehicle}
              onToggle={() => setOpenVehicle((v) => !v)}
            />
          )}
          {openVehicle && (
          <div className="rounded-2xl border border-border/70 bg-card p-3 space-y-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
            {!hasVehicle && <SectionHeader icon={Car} title="Kendaraan" />}
            {vehiclesLoading ? (
              <PageLoader />
            ) : vehicles.length === 0 ? (
              <button
                type="button"
                onClick={() => navigate("/my-vehicles")}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl border border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 transition text-left"
              >
                <span className="h-9 w-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                  <Plus className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-small font-semibold">Tambah Kendaraan</span>
                  <span className="block text-small text-muted-foreground">Diperlukan untuk booking</span>
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </button>
            ) : (
              <ScrollHintRow className="flex gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1">
                {vehicles.map((v) => {
                  const active = selectedVehicleId === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => pickVehicle(v)}
                      className={cn(
                        "shrink-0 w-[160px] text-left rounded-2xl border p-2.5 transition-all",
                        active
                          ? "border-primary bg-primary/5 shadow-[0_4px_14px_-4px_hsl(var(--primary)/0.45)]"
                          : "border-border/70 bg-card"
                      )}
                    >
                      <div className="flex items-start justify-between mb-1">
                        <div className="h-7 w-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                          <Car className="h-3.5 w-3.5" />
                        </div>
                        {active && (
                          <span className="h-5 w-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <p className="text-small font-semibold leading-tight line-clamp-1">
                        {v.brand} {v.model}
                      </p>
                      <p className="text-caption text-muted-foreground mt-0.5 font-mono uppercase">
                        {v.license_plate}
                      </p>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => navigate("/my-vehicles")}
                  className="shrink-0 w-[100px] rounded-2xl border border-dashed border-border/80 flex flex-col items-center justify-center gap-1 text-muted-foreground active:scale-[0.98] transition py-3"
                >
                  <Plus className="h-4 w-4" />
                  <span className="text-small font-medium">Tambah</span>
                </button>
              </ScrollHintRow>
            )}
          </div>
          )}
          </div>

          {/* Schedule */}
          <div className={cn("booking-step space-y-3", step !== 2 && "hidden lg:block")}>
          {/* Lokasi Servis + pemilihan cabang */}
          <PickupLocationSection
            value={pickup}
            onChange={setPickup}
            selectedBranchSlug={selectedBranchId}
            onSelectBranchSlug={(slug) => {
              if (slug !== selectedBranchId) {
                branchSelectionTouched.current = true;
                setSelectedBranchId(slug);
                setOpenBranch(false);
              }
            }}
          />

          {hasSchedule && selectedDate && selectedTime && (
            <CollapsedRow
              icon={CalendarDays}
              label="Jadwal"
              summary={`${format(selectedDate, "EEE, d MMM", { locale: idLocale })} • ${selectedTime}`}
              isOpen={openSchedule}
              onToggle={() => setOpenSchedule((v) => !v)}
            />
          )}
          {openSchedule && (
          <div className="rounded-2xl border border-border/70 bg-card p-3 space-y-3 animate-in fade-in slide-in-from-top-1 duration-200">
            {!hasSchedule && <SectionHeader icon={CalendarDays} title="Jadwal" />}

            {/* Date strip - next 14 days */}
            <ScrollHintRow className="flex gap-1.5 overflow-x-auto -mx-1 px-1 pb-1 scrollbar-hide">
              {Array.from({ length: 14 }).map((_, i) => {
                const d = new Date();
                d.setHours(0, 0, 0, 0);
                d.setDate(d.getDate() + i);
                const active = selectedDate && isSameLocalDay(d, selectedDate);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedDate(d)}
                    className={cn(
                      "shrink-0 w-14 py-2 rounded-xl border text-center transition-all",
                      active
                        ? "booking-selection-solid bg-[#1A1D23] text-white border-[#1A1D23] dark:bg-primary dark:border-primary dark:text-white"
                        : "bg-card border-border/60 active:scale-95"
                    )}
                  >
                    <p className="text-caption font-medium opacity-80 leading-none">
                      {i === 0 ? "Hari ini" : d.toLocaleDateString("id-ID", { weekday: "short" })}
                    </p>
                    <p className="text-base font-bold leading-tight mt-1">{d.getDate()}</p>
                    <p className="text-caption opacity-70 leading-none">
                      {d.toLocaleDateString("id-ID", { month: "short" })}
                    </p>
                  </button>
                );
              })}
            </ScrollHintRow>

            {/* Time slots */}
            {selectedDate && (
              <div>
                <div className="flex items-center justify-between mb-1.5 px-0.5">
                  <span className="text-small uppercase tracking-wide font-semibold text-muted-foreground">Jam</span>
                  {isSameLocalDay(selectedDate, now) && (
                    <span className="text-caption text-primary">+30 mnt dari sekarang</span>
                  )}
                </div>
                {slotError ? (
                  <div className="py-3 text-center">
                    <p className="text-xs text-muted-foreground">{slotError}</p>
                    <button
                      type="button"
                      onClick={() => void refreshSlotAvailability()}
                      className="mt-2 min-h-11 px-4 text-xs font-semibold text-foreground"
                    >
                      Coba lagi
                    </button>
                  </div>
                ) : availableSlots.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-3 text-center">
                    Slot habis untuk hari ini. Pilih tanggal lain.
                  </p>
                ) : (
                  <div className="grid grid-cols-4 gap-1.5">
                    {availableSlots.map((slot) => {
                      const info = slotInfo[slot];
                      const isFull = info?.status === "full";
                      const isClosed = info?.status === "closed";
                      const disabled = isFull || isClosed;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={disabled}
                          onClick={() => !disabled && setSelectedTime(slot)}
                          title={
                            isClosed ? "Slot ditutup"
                            : isFull ? "Slot penuh"
                            : info ? `${info.remaining}/${info.max} tersisa` : undefined
                          }
                          className={cn(
                            "h-12 rounded-xl border text-small font-semibold transition-all flex flex-col items-center justify-center gap-0.5",
                            disabled && "opacity-50 cursor-not-allowed line-through",
                            !disabled && selectedTime === slot
                              ? "booking-selection-solid bg-[#1A1D23] text-white border-[#1A1D23] dark:bg-primary dark:border-primary dark:text-white"
                              : !disabled && "bg-card border-border/60 active:scale-95"
                          )}
                        >
                          <span>{slot}</span>
                          {info && (
                            <span className={cn(
                              "text-caption font-normal",
                              isFull ? "text-destructive" : isClosed ? "text-muted-foreground" : selectedTime === slot ? "text-white/80" : "text-muted-foreground"
                            )}>
                              {isClosed ? "Tutup" : isFull ? "Penuh" : `${info.remaining}/${info.max}`}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
          )}

          </div>

          <div className={cn("booking-step space-y-3", step !== 3 && "hidden lg:block")}>
          <div className="rounded-[24px] bg-white dark:bg-card p-4 shadow-[0_2px_8px_rgba(26,29,35,0.06)] lg:hidden">
            <h3 className="text-title font-bold text-[#1A1D23] dark:text-foreground">Ringkasan booking</h3>
            <dl className="mt-3 space-y-2 text-body">
              <div className="flex items-start justify-between gap-3">
                <dt className="shrink-0 text-[#4B515C] dark:text-muted-foreground">Layanan</dt>
                <dd className="min-w-0 text-right font-semibold text-[#1A1D23] dark:text-foreground">
                  {selectedServices.map((service) => service.name).join(", ") || "Belum dipilih"}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="shrink-0 text-[#4B515C] dark:text-muted-foreground">Kendaraan</dt>
                <dd className="min-w-0 text-right font-semibold text-[#1A1D23] dark:text-foreground">
                  {carType || "Belum dipilih"}{carPlate ? ` · ${carPlate}` : ""}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="shrink-0 text-[#4B515C] dark:text-muted-foreground">Cabang</dt>
                <dd className="min-w-0 text-right font-semibold text-[#1A1D23] dark:text-foreground">{selectedBranch.name}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="shrink-0 text-[#4B515C] dark:text-muted-foreground">Jadwal</dt>
                <dd className="min-w-0 text-right font-semibold text-[#1A1D23] dark:text-foreground">
                  {selectedDate && selectedTime
                    ? `${format(selectedDate, "EEEE, d MMMM", { locale: idLocale })} · ${selectedTime}`
                    : "Belum dipilih"}
                </dd>
              </div>
            </dl>
            {appliedRedemption && (
              <p className="mt-3 rounded-2xl bg-[#F1F2F4] dark:bg-muted px-3 py-2 text-body text-[#1A1D23] dark:text-foreground">
                Voucher terpilih: <span className="font-semibold">{appliedRedemption.reward_name}</span>
              </p>
            )}
          </div>

          {/* Catatan / Keluhan */}
          <div className="rounded-2xl border border-border/70 bg-card p-3 space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
            <SectionHeader icon={StickyNote} title="Catatan / Keluhan" />
            <Textarea
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value.slice(0, 500))}
              placeholder="Contoh: AC kurang dingin"
              className="min-h-[84px] resize-none text-small rounded-xl bg-[#F1F2F4] dark:bg-muted border-border/60"
            />
            <div className="flex justify-end">
              <span className="text-caption text-muted-foreground tabular-nums">
                {customerNotes.length}/500
              </span>
            </div>
          </div>

          {/* Redemption + Summary */}
          {hasService && (
            <RedemptionCodeInput
              userId={user?.id}
              onRedemptionApplied={setAppliedRedemption}
              appliedRedemption={appliedRedemption}
              selectedServiceCategories={Array.from(new Set(selectedServices.map((s) => s.category)))}
              selectedServiceIds={selectedServices.map((s) => s.id)}
              selectedServiceItems={selectedServices.map((s) => ({
                id: s.id,
                category: s.category,
                price: s.price,
                qty: qtyOf(s.id),
              }))}
            />
          )}

          {hasService && (
            <CashbackUsageInput
              userId={user?.id}
              totalBeforeCashback={priceInfo.final + pickupTotalFee}
              cashbackToUse={cashbackToUse}
              onChange={setCashbackToUse}
              services={selectedServices.map((s) => ({ id: s.id, category: s.category }))}
            />

          )}

          {hasService && (
            <div className="rounded-2xl border border-border/70 bg-card p-4">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2 mb-3">
                <Receipt className="h-4 w-4 text-primary" />
                Rincian Pembayaran
              </h3>

              {/* Per-service line items */}
              <ul className="space-y-2 mb-3">
                {selectedServices.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-start justify-between gap-3 text-small"
                  >
                    <span className="text-muted-foreground line-clamp-1 flex-1">
                      {s.name}
                      {qtyOf(s.id) > 1 && (
                        <span className="text-foreground font-semibold"> ×{qtyOf(s.id)}</span>
                      )}
                    </span>
                    <span className="text-foreground font-medium tabular-nums shrink-0">
                      {formatIDR(s.price * qtyOf(s.id))}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="border-t border-border/50 my-2" />

              {/* Summary rows */}
              <div className="space-y-1.5 text-small">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Subtotal Pesanan
                  </span>
                  <span className="text-foreground tabular-nums">
                    {formatIDR(priceInfo.original)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground inline-flex items-center gap-1">
                    Estimasi Durasi
                  </span>
                  <span className="text-foreground tabular-nums">
                    {totalDuration > 0 ? `${totalDuration} menit` : "Ditentukan bengkel"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground inline-flex items-center gap-1">
                    Biaya Layanan
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          aria-label="Info biaya layanan"
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent
                        side="top"
                        align="start"
                        className="text-xs w-60"
                      >
                        Biaya layanan untuk pemesanan dan dukungan pelanggan
                        Bengkel Mobil Stroban. Saat ini gratis.
                      </PopoverContent>
                    </Popover>
                  </span>
                  <span className="text-emerald-600 font-medium">GRATIS</span>
                </div>

                {priceInfo.discount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground inline-flex items-center gap-1">
                      <Tag className="h-3.5 w-3.5" /> Voucher Diskon
                      {appliedRedemption?.reward_name && (
                        <span className="text-caption text-muted-foreground/80">
                          ({appliedRedemption.reward_name})
                        </span>
                      )}
                    </span>
                    <span className="text-primary font-medium tabular-nums">
                      −{formatIDR(priceInfo.discount)}
                    </span>
                  </div>
                )}

                {pickup.serviceLocation === "pickup" && pickup.pickupFee > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Biaya penjemputan</span>
                    <span className="text-foreground font-medium tabular-nums">
                      {formatIDR(pickup.pickupFee)}
                    </span>
                  </div>
                )}
                {pickup.serviceLocation === "pickup" && pickup.withReturn && pickup.returnFee > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Biaya Antar Pulang</span>
                    <span className="text-foreground font-medium tabular-nums">
                      {formatIDR(pickup.returnFee)}
                    </span>
                  </div>
                )}
                {cashbackToUse > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground inline-flex items-center gap-1">
                      <Tag className="h-3.5 w-3.5" /> Saldo Cashback Dipakai
                    </span>
                    <span className="text-primary font-medium tabular-nums">
                      −{formatIDR(cashbackToUse)}
                    </span>
                  </div>
                )}
              </div>
              {appliedRedemption?.reward_mode === "cashback" && (
                <div className="mt-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 text-small text-emerald-700 dark:text-emerald-300">
                  Akan dapat cashback{" "}
                  <span className="font-semibold">
                    {appliedRedemption.discount_type === "percentage"
                      ? `${appliedRedemption.discount_value}% dari total`
                      : formatIDR(appliedRedemption.discount_value)}
                  </span>{" "}
                  ke Saldo Cashback setelah servis selesai.
                </div>
              )}

              <div className="border-t border-border/60 my-3" />

              {/* Grand total */}
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-sm font-bold text-foreground leading-none">
                    Total Pembayaran
                  </p>
                  <p className="text-caption text-muted-foreground mt-1">
                    {selectedServices.length} layanan
                  </p>
                </div>
                <span className="text-title-xl font-bold text-[#1A1D23] dark:text-foreground leading-none tabular-nums">
                  {formatIDR(Math.max(0, priceInfo.final + pickupTotalFee - cashbackToUse))}
                </span>
              </div>
            </div>
          )}
          </div>
        </aside>
      </main>

      {/* Sticky bottom bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 hidden bg-background border-t border-border safe-area-bottom lg:block">
        <div className="container mx-auto px-3 py-3">
          {!isComplete ? (
            <div className="flex items-center gap-2">
              <div className="flex-1 text-small text-muted-foreground">
                {!hasService && "Pilih minimal 1 layanan."}
                {hasService && !hasVehicle && "Pilih kendaraan."}
                {hasService && hasVehicle && !hasSchedule && "Pilih tanggal & jam."}
                {hasService && hasVehicle && hasSchedule && !hasBranch && "Pilih cabang."}
              </div>
              <Button disabled className="h-11 rounded-xl px-6">
                Lanjut <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          ) : (
            <Button
              onClick={() => submitBooking()}
              disabled={isSubmitting || isVerified === false}
              className="w-full h-12 rounded-xl text-sm font-semibold gap-2"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <><Check className="h-4 w-4" /> Konfirmasi Pesanan Booking</>
              )}
            </Button>
          )}
        </div>
      </div>
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E5E7EB] dark:border-border/70 bg-white dark:bg-background px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)] shadow-[0_-4px_16px_rgba(26,29,35,0.08)] lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          {step > 1 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => moveToStep(step === 3 ? 2 : 1)}
              className="h-[3.125rem] shrink-0 rounded-full border-[#DADDE2] dark:border-border px-5 text-[#1A1D23] dark:text-foreground"
            >
              Kembali
            </Button>
          )}
          {step === 1 && (
            <Button
              type="button"
              onClick={() => moveToStep(2)}
              disabled={!canContinueStepOne}
              className="h-[3.125rem] w-full rounded-full bg-[#D60000] text-body font-semibold text-white hover:bg-[#B80000]"
            >
              Lanjut pilih jadwal <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          )}
          {step === 2 && (
            <Button
              type="button"
              onClick={() => moveToStep(3)}
              disabled={!canContinueStepTwo}
              className="h-[3.125rem] flex-1 rounded-full bg-[#D60000] text-body font-semibold text-white hover:bg-[#B80000]"
            >
              Lanjut ringkasan <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          )}
          {step === 3 && (
            <Button
              type="button"
              onClick={() => void submitBooking()}
              disabled={!isComplete || isSubmitting || isVerified === false}
              className="h-[3.125rem] flex-1 rounded-full bg-[#D60000] text-body font-semibold text-white hover:bg-[#B80000]"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>Booking <Check className="ml-2 h-4 w-4" /></>
              )}
            </Button>
          )}
        </div>
        {step === 2 && (!branchPreferenceReady || findingNextSlot || slotLoading) && (
          <p className="mx-auto mt-2 max-w-lg text-center text-small text-[#4B515C] dark:text-muted-foreground" aria-live="polite">
            {!branchPreferenceReady
              ? "Menyiapkan cabang terakhir…"
              : findingNextSlot
                ? "Mencari jadwal terdekat…"
                : "Memeriksa ketersediaan jadwal…"}
          </p>
        )}
      </div>

      {/* Service info popup */}
      <Dialog open={!!infoService} onOpenChange={(o) => !o && setInfoService(null)}>
        <DialogContent className="max-w-sm p-0 overflow-hidden rounded-2xl border-border">
          <DialogHeader className="px-5 pt-5 pb-2 text-left">
            <div className="flex items-start gap-3">
              <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Wrench className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <DialogTitle className="text-body-lg font-bold leading-tight">
                  {infoService?.name}
                </DialogTitle>
                <DialogDescription className="text-small capitalize mt-0.5">
                  {infoService?.category}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="px-5 pb-4 space-y-3">
            {infoService?.description && (
              <p className="text-small leading-relaxed text-foreground/80">
                {infoService.description}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-[#F1F2F4] dark:bg-muted p-3">
                <p className="text-caption uppercase tracking-wide text-muted-foreground leading-none">Durasi</p>
                <p className="text-sm font-bold mt-1.5 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> {infoService?.duration ? `${infoService.duration} menit` : "Ditentukan bengkel"}
                </p>
              </div>
              <div className="rounded-xl bg-primary/10 p-3">
                <p className="text-caption uppercase tracking-wide text-primary/80 leading-none">Harga</p>
                <p className="text-sm font-bold text-primary mt-1.5">
                  {infoService ? formatIDR(infoService.price) : "-"}
                </p>
              </div>
            </div>
          </div>
          <DialogFooter className="px-5 pb-5 pt-1 flex-row gap-2">
            <Button variant="outline" onClick={() => setInfoService(null)} className="flex-1 rounded-xl">
              Tutup
            </Button>
            <Button
              onClick={() => {
                if (infoService && !selectedServiceIds.includes(infoService.id)) {
                  toggleService(infoService.id);
                }
                setInfoService(null);
              }}
              className="flex-1 rounded-xl"
            >
              {infoService && selectedServiceIds.includes(infoService.id) ? "Sudah Dipilih" : "Pilih"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const SectionHeader = ({
  icon: Icon, title, subtitle,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle?: string;
}) => (
  <div className="flex items-center justify-between px-1">
    <div className="flex items-center gap-2">
      <span className="h-7 w-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <h2 className="text-small font-bold tracking-tight">{title}</h2>
    </div>
    {subtitle && <span className="text-small text-muted-foreground">{subtitle}</span>}
  </div>
);

const CollapsedRow = ({
  icon: Icon, label, summary, detail, isOpen, onToggle,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  summary: string;
  detail?: string;
  isOpen: boolean;
  onToggle: () => void;
}) => (
  <button
    type="button"
    onClick={onToggle}
    aria-expanded={isOpen}
    className="w-full rounded-2xl border border-border/70 bg-card p-3 flex items-center gap-3 text-left active:scale-[0.99] transition hover:border-primary/40"
  >
    <span className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
      <Icon className="h-4 w-4" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-caption uppercase tracking-wide text-muted-foreground leading-none">
        {label}
      </span>
      <span className="block text-small font-semibold leading-tight mt-1 truncate">
        {summary}
      </span>
      {detail && (
        <span className="block text-small text-muted-foreground truncate mt-0.5">
          {detail}
        </span>
      )}
    </span>
    <ChevronDown
      className={cn(
        "h-5 w-5 text-muted-foreground shrink-0 transition-transform duration-300",
        isOpen && "rotate-180 text-primary"
      )}
    />
  </button>
);

export default Booking;
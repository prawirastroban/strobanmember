import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, CarFront, ChevronRight, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import NotificationBell from "@/components/NotificationBell";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import MobileNav from "@/components/MobileNav";
import { useUserRole } from "@/hooks/useUserRole";
import { findNextAvailableSlot } from "@/hooks/useSlotAvailability";

const SERVICE_TIME_SLOTS = ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];

const formatShortDate = (date: string) => {
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short" }).format(parsed);
};

type Branch = { id: string; name: string; slug: string };
type Booking = {
  id: string;
  branch: string | null;
  service_name: string | null;
  status: string;
  car_type: string | null;
};
type ActiveService = { name: string; branch: string | null };

const MobileHomeHeader = () => {
  const { user } = useAuth();
  const { isAdminOrStaff } = useUserRole();
  const navigate = useNavigate();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchSlug, setBranchSlug] = useState("");
  const [vehicleName, setVehicleName] = useState("Pilih kendaraan");
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [activeService, setActiveService] = useState<ActiveService | null>(null);
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState(false);
  const [slot, setSlot] = useState<{ date: string; time: string } | null>(null);
  const [slotLoading, setSlotLoading] = useState(true);
  const [slotError, setSlotError] = useState(false);
  const [slotRetry, setSlotRetry] = useState(0);

  const loadHomeData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const dataRequests = Promise.all([
      supabase
        .from("vehicles")
        .select("id,brand,model,license_plate,is_default,created_at")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(1),
      supabase
        .from("bookings")
        .select("id,branch,booking_date,booking_time,service_name,status,car_type,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("branches")
        .select("id,name,slug")
        .eq("is_active", true)
        .order("sort_order")
        .limit(50),
      supabase
        .from("spk_orders")
        .select("id,booking_id,branch_id,status,created_at")
        .eq("customer_id", user.id)
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    let responses: Awaited<typeof dataRequests>;
    try {
      responses = await dataRequests;
    } catch {
      setDataError(true);
      setLoading(false);
      return;
    }
    const [vehicleRes, bookingRes, branchRes, spkRes] = responses;

    const hasError = !!(vehicleRes.error || bookingRes.error || branchRes.error || spkRes.error);
    setDataError(hasError);

    const branchRows = (branchRes.data ?? []) as Branch[];
    const bookings = (bookingRes.data ?? []) as Booking[];
    const spks = spkRes.data ?? [];
    setBranches(branchRows);

    const vehicle = vehicleRes.data?.[0];
    if (vehicle) {
      setVehicleId(vehicle.id);
      setVehicleName(`${vehicle.brand} ${vehicle.model}${vehicle.license_plate ? ` · ${vehicle.license_plate}` : ""}`);
    } else {
      setVehicleId(null);
      setVehicleName("Pilih kendaraan");
    }

    const branchFor = (value: string | null | undefined) => {
      if (!value) return undefined;
      const normalized = value.trim().toLowerCase();
      return branchRows.find((branch) => branch.slug.toLowerCase() === normalized || branch.name.toLowerCase() === normalized);
    };

    const lastBookedBranch = bookings.map((booking) => branchFor(booking.branch)).find(Boolean);
    const selectedBranch = lastBookedBranch ?? branchRows[0];
    setBranchSlug(selectedBranch?.slug ?? "");

    const activeSpk = spks.find((item) => !["draft", "closed", "cancelled"].includes(item.status));
    const spkBooking = activeSpk?.booking_id
      ? bookings.find((booking) => booking.id === activeSpk.booking_id)
      : undefined;
    const activeBooking = bookings.find((booking) => !["completed", "cancelled"].includes(booking.status));

    if (activeSpk) {
      const branch = branchRows.find((item) => item.id === activeSpk.branch_id);
      setActiveService({
        name: spkBooking?.car_type ? `${spkBooking.car_type} sedang diservis` : "Servis sedang berjalan",
        branch: branch?.name ?? branchFor(spkBooking?.branch)?.name ?? selectedBranch?.name ?? null,
      });
    } else if (activeBooking) {
      setActiveService({
        name: activeBooking.status === "in_progress"
          ? `${activeBooking.car_type || activeBooking.service_name || "Servis"} sedang dikerjakan`
          : activeBooking.service_name || "Booking servis",
        branch: branchFor(activeBooking.branch)?.name ?? selectedBranch?.name ?? null,
      });
    } else {
      setActiveService(null);
    }

    setLoading(false);
  }, [user]);

  useEffect(() => {
    void loadHomeData();
  }, [loadHomeData]);

  useEffect(() => {
    if (!branchSlug) {
      setSlot(null);
      setSlotLoading(false);
      return;
    }

    let active = true;
    setSlotLoading(true);
    setSlotError(false);
    void findNextAvailableSlot(branchSlug, SERVICE_TIME_SLOTS)
      .then((nextSlot) => {
        if (active) setSlot(nextSlot);
      })
      .catch(() => {
        if (active) {
          setSlot(null);
          setSlotError(true);
        }
      })
      .finally(() => {
        if (active) setSlotLoading(false);
      });

    return () => {
      active = false;
    };
  }, [branchSlug, slotRetry]);

  const name = (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0] || "Tamu";
  const initials = name === "Tamu" ? "U" : name.slice(0, 2).toUpperCase();
  const branchName = branches.find((branch) => branch.slug === branchSlug)?.name || "Pilih cabang";
  const bookingParams = new URLSearchParams();
  if (vehicleId) bookingParams.set("vehicle", vehicleId);
  if (branchSlug) bookingParams.set("branch", branchSlug);
  if (slot) {
    bookingParams.set("date", slot.date);
    bookingParams.set("time", slot.time);
  }
  const bookingUrl = `/booking${bookingParams.toString() ? `?${bookingParams.toString()}` : ""}`;

  return (
    <section className="px-5 pt-[max(1rem,env(safe-area-inset-top,0px))]">
      <header className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-[0.9375rem] text-[#5C6370]">Selamat sore, {name}</p>
          <h1 className="mt-1 max-w-[280px] text-[1.75rem] font-extrabold leading-[1.08] tracking-[-0.02em] text-[#1A1D23]">
            Mau servis apa hari ini?
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {isAdminOrStaff && <MobileNav />}
          <NotificationBell />
          <Avatar className="h-11 w-11 bg-[#1A1D23]">
            <AvatarFallback className="bg-[#1A1D23] text-[13px] font-bold text-white">{initials}</AvatarFallback>
          </Avatar>
        </div>
      </header>

      <div className="mt-5 rounded-[24px] bg-white p-2 shadow-[0_10px_30px_rgba(26,29,35,0.08)]">
        <button type="button" onClick={() => navigate("/cabang")} className="flex min-h-[60px] w-full items-center gap-3 px-2 text-left">
          <MapPin className="h-5 w-5 shrink-0 text-[#5C6370]" strokeWidth={2} />
          <span className="min-w-0">
            <span className="block text-[12px] text-[#5C6370]">Cabang</span>
            <span className="block truncate text-[0.9375rem] font-semibold text-[#1A1D23]">{branchName}</span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => slotError ? setSlotRetry((value) => value + 1) : navigate(bookingUrl)}
          aria-label={slotError ? "Coba lagi memuat jadwal" : "Pilih tanggal dan jam"}
          className="flex min-h-[60px] w-full items-center gap-3 border-t border-[#EEF0F3] px-2 text-left"
        >
          <CalendarDays className="h-5 w-5 shrink-0 text-[#5C6370]" strokeWidth={2} />
          <span className="min-w-0">
            <span className="block text-[12px] text-[#5C6370]">Tanggal & jam</span>
            <span className="block truncate text-[0.9375rem] font-semibold text-[#1A1D23]">
              {slotLoading ? "Mencari jadwal terdekat…" : slotError ? "Jadwal belum dimuat · Coba lagi" : slot ? `${formatShortDate(slot.date)} · ${slot.time.replace(":", ".")}` : "Pilih jadwal"}
            </span>
          </span>
        </button>
        <div className="flex min-h-[64px] w-full items-center gap-3 border-t border-[#EEF0F3] px-2">
          <button type="button" onClick={() => navigate(user ? "/my-vehicles" : "/auth")} className="flex min-h-[60px] min-w-0 flex-1 items-center gap-3 text-left">
            <CarFront className="h-5 w-5 shrink-0 text-[#5C6370]" strokeWidth={2} />
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] text-[#5C6370]">Kendaraan</span>
              <span className="block truncate text-[0.9375rem] font-semibold text-[#1A1D23]">{vehicleName}</span>
            </span>
          </button>
          <button type="button" onClick={() => navigate(bookingUrl)} aria-label="Lanjut booking" className="flex h-[46px] w-[46px] shrink-0 translate-y-1 items-center justify-center rounded-[14px] bg-[#D60000] text-white shadow-[0_3px_10px_rgba(214,0,0,0.30)] transition-transform active:scale-95">
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {dataError && (
        <button
          type="button"
          onClick={() => void loadHomeData()}
          className="mt-2 min-h-11 w-full rounded-full text-[0.875rem] font-semibold text-[#4B515C]"
        >
          Data belum dimuat · Coba lagi
        </button>
      )}

      {activeService && (
        <button type="button" onClick={() => navigate("/pesanan")} className="mt-3 flex min-h-[64px] w-full items-center gap-3 rounded-[18px] bg-white px-4 text-left shadow-[0_2px_8px_rgba(26,29,35,0.06)]">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#D60000]" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[0.875rem] font-bold text-[#1A1D23]">{activeService.name}</span>
            {activeService.branch && <span className="block truncate text-[12px] text-[#5C6370]">{activeService.branch}</span>}
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-[#5C6370]" />
        </button>
      )}
    </section>
  );
};

export default MobileHomeHeader;

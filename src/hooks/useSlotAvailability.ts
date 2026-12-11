import { useCallback, useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { filterFutureSlots } from "@/lib/timeSlots";

export type SlotInfo = {
  time: string;
  status: "available" | "full" | "closed";
  booked: number;
  max: number;
  remaining: number;
  effectiveMax: number;
};

const DEFAULT_CAPACITY = 3;

async function fetchSlotInfo(
  branch: string,
  date: string,
  timeSlots: string[],
): Promise<Record<string, SlotInfo>> {
  const [slotsRes, bookingsRes] = await Promise.all([
    supabase.rpc("get_booking_slots", { _branch: branch, _date: date }),
    supabase.rpc("get_slot_booked_counts", { _branch: branch, _date: date }),
  ]);
  if (slotsRes.error) throw slotsRes.error;
  if (bookingsRes.error) throw bookingsRes.error;

  const slotMap = new Map<string, { max: number; status: string }>();
  (slotsRes.data ?? []).forEach((slot) => {
    slotMap.set(slot.slot_time.slice(0, 5), { max: slot.max_capacity, status: slot.status });
  });

  const counts = new Map<string, number>();
  (bookingsRes.data ?? []).forEach((booking) => {
    counts.set(booking.booking_time.slice(0, 5), booking.booked);
  });

  const result: Record<string, SlotInfo> = {};
  for (const time of timeSlots) {
    const config = slotMap.get(time);
    const max = config?.max ?? DEFAULT_CAPACITY;
    const booked = counts.get(time) ?? 0;
    let status: SlotInfo["status"] = "available";
    if (config?.status === "closed") status = "closed";
    else if (booked >= max) status = "full";
    result[time] = {
      time,
      status,
      booked,
      max,
      remaining: Math.max(0, max - booked),
      effectiveMax: status === "closed" ? 0 : max,
    };
  }
  return result;
}

export async function findNextAvailableSlot(
  branch: string,
  timeSlots: string[],
  startDate = new Date(),
  daysToCheck = 14,
): Promise<{ date: string; time: string } | null> {
  for (let offset = 0; offset < daysToCheck; offset += 1) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + offset);
    const dateKey = format(date, "yyyy-MM-dd");
    const slotInfo = await fetchSlotInfo(branch, dateKey, timeSlots);
    const available = filterFutureSlots(timeSlots, date).find(
      (time) => slotInfo[time]?.status === "available",
    );
    if (available) return { date: dateKey, time: available };
  }

  return null;
}

export function useSlotAvailability(
  branch: string | null,
  date: Date | null,
  timeSlots: string[],
) {
  const [slots, setSlots] = useState<Record<string, SlotInfo>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dateStr = date ? format(date, "yyyy-MM-dd") : null;
  const timeSlotsKey = timeSlots.join(",");
  const stableTimeSlots = useMemo(
    () => timeSlotsKey.split(",").filter(Boolean),
    [timeSlotsKey],
  );

  const load = useCallback(async () => {
    if (!branch || !dateStr) {
      setSlots({});
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      setSlots(await fetchSlotInfo(branch, dateStr, stableTimeSlots));
    } catch {
      setSlots({});
      setError("Jadwal belum dapat dimuat.");
    } finally {
      setLoading(false);
    }
  }, [branch, dateStr, stableTimeSlots]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!branch || !dateStr) return;
    const channel = supabase
      .channel(`slot-${branch}-${dateStr}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "booking_slots", filter: `branch=eq.${branch}` },
        () => { void load(); },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookings", filter: `branch=eq.${branch}` },
        () => { void load(); },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [branch, dateStr, load]);

  return { slots, loading, error, refresh: load };
}

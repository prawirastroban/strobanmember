import { useState } from "react";
import { Loader2, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { loyaltyAdjustmentPayload, loyaltyAdjustmentSchema } from "@/lib/loyaltyAdjustment";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerId: string;
  customerName?: string;
  currentPoints: number;
  onSaved: () => void;
}

export default function AdminLoyaltyAdjustDialog({ open, onOpenChange, customerId, customerName, currentPoints, onSaved }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [type, setType] = useState<"add" | "deduct">("add");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const changeOpen = (next: boolean) => {
    if (submitting) return;
    if (!next) {
      setType("add"); setAmount(""); setDescription(""); setErrors({});
    }
    onOpenChange(next);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting || !user) return;
    const parsed = loyaltyAdjustmentSchema.safeParse({ type, amount, description });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc("adjust_loyalty_points", loyaltyAdjustmentPayload(parsed.data, customerId, user.id));
      if (error) throw error;
      toast({ title: "Poin berhasil disesuaikan", description: `Saldo baru: ${Number(data ?? 0).toLocaleString("id-ID")} poin` });
      setType("add"); setAmount(""); setDescription("");
      onOpenChange(false);
      onSaved();
    } catch (error) {
      toast({ variant: "destructive", title: "Gagal menyesuaikan poin", description: error instanceof Error ? error.message : "Silakan coba lagi. Isian Anda tetap tersimpan." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="max-w-md max-h-[85dvh]" hideClose={submitting}>
        <DialogHeader className="pr-6">
          <DialogTitle className="flex items-center gap-2"><Star className="h-5 w-5 shrink-0 text-primary" /> Sesuaikan Poin Loyalitas</DialogTitle>
          <DialogDescription className="break-words">
            {customerName ? `Untuk ${customerName}. ` : ""}Saldo saat ini: <span className="font-semibold text-foreground tabular-nums">{currentPoints.toLocaleString("id-ID")} poin</span>
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="loyalty-type">Jenis</Label>
            <Select value={type} onValueChange={(value) => setType(value === "deduct" ? "deduct" : "add")} disabled={submitting}>
              <SelectTrigger id="loyalty-type" className="min-h-11"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="add">Tambah poin</SelectItem><SelectItem value="deduct">Kurangi poin</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="loyalty-amount">Jumlah poin *</Label>
            <Input id="loyalty-amount" type="number" min="1" step="1" inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} disabled={submitting} className="min-h-11 text-base" aria-invalid={!!errors.amount} aria-describedby={errors.amount ? "loyalty-amount-error" : undefined} />
            {errors.amount && <p id="loyalty-amount-error" className="text-sm text-destructive" role="alert">{errors.amount}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="loyalty-reason">Keterangan / Alasan *</Label>
            <Textarea id="loyalty-reason" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={200} rows={3} disabled={submitting} className="text-base" aria-invalid={!!errors.description} aria-describedby={errors.description ? "loyalty-reason-error" : undefined} />
            {errors.description && <p id="loyalty-reason-error" className="text-sm text-destructive" role="alert">{errors.description}</p>}
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => changeOpen(false)} disabled={submitting} className="min-h-11">Batal</Button>
            <Button type="submit" disabled={submitting || !user} className="min-h-11 gap-2">{submitting && <Loader2 className="h-4 w-4 animate-spin" />}Simpan</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
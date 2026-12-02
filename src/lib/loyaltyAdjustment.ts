import { z } from "zod";

export const loyaltyAdjustmentSchema = z.object({
  type: z.enum(["add", "deduct"]),
  amount: z.coerce.number().int("Jumlah poin harus bilangan bulat").positive("Jumlah poin harus lebih besar dari 0").max(2147483647, "Jumlah poin terlalu besar"),
  description: z.string().trim().min(3, "Alasan wajib diisi (minimal 3 karakter)").max(200, "Alasan maksimal 200 karakter"),
});

export function loyaltyAdjustmentPayload(
  adjustment: z.infer<typeof loyaltyAdjustmentSchema>, customerId: string, actorId: string,
) {
  return {
    _user_id: customerId,
    _points: adjustment.type === "deduct" ? -adjustment.amount : adjustment.amount,
    _transaction_type: adjustment.type,
    _description: adjustment.description,
    _created_by: actorId,
  };
}
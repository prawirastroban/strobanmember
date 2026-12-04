-- Tandai "used" voucher promo/reward yang sudah pernah dipakai di booking yang tidak batal,
-- tapi statusnya masih "active" karena bug lama. Hanya mengubah status voucher, bukan booking.
UPDATE public.promo_claims pc
   SET status = 'used',
       used_at = b.first_used
  FROM (
    SELECT promo_claim_id, min(created_at) AS first_used
      FROM public.bookings
     WHERE discount_source = 'promo' AND promo_claim_id IS NOT NULL AND status <> 'cancelled'
     GROUP BY promo_claim_id
  ) b
 WHERE pc.id = b.promo_claim_id
   AND pc.status = 'active';
UPDATE public.reward_redemptions rr
   SET status = 'used',
       used_at = b.first_used
  FROM (
    SELECT user_id, discount_code, min(created_at) AS first_used
      FROM public.bookings
     WHERE discount_source = 'reward' AND discount_code IS NOT NULL AND status <> 'cancelled'
     GROUP BY user_id, discount_code
  ) b
 WHERE rr.redemption_code = b.discount_code
   AND rr.user_id = b.user_id
   AND rr.status = 'active';
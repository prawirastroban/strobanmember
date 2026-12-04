-- P0-4: users may only change their own basic profile fields.
--
-- RLS "Users can update own profile" lets any signed-in user UPDATE every column of
-- their own row, including is_verified, phone_verified, is_flagged, fraud_score,
-- referred_by, referral_code, customer_id, acquisition_source and assigned_branch
-- (assigned_branch decides which branch an admin_cabang may see).
--
-- The app (current and older Android builds) only ever writes: full_name, phone,
-- avatar_url, onboarding_step, onboarding_completed_at, referral_terms_accepted_at,
-- referral_terms_version. Everything else is written by SECURITY DEFINER functions,
-- triggers or edge functions (service_role), which are not affected by this guard.
CREATE OR REPLACE FUNCTION public.guard_profile_self_write()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- Only direct writes from the app (PostgREST roles) are checked.
  IF current_user NOT IN ('authenticated', 'anon') OR auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- Profiles are normally created by handle_new_user(). A direct insert from the
    -- app may only carry basic fields; protected fields fall back to safe values.
    NEW.is_verified := true;
    NEW.phone_verified := false;
    NEW.phone_verified_at := NULL;
    NEW.is_flagged := false;
    NEW.flagged_reason := NULL;
    NEW.flagged_at := NULL;
    NEW.fraud_score := 0;
    NEW.referred_by := NULL;
    NEW.referral_code := NULL;
    NEW.customer_id := NULL;
    NEW.assigned_branch := NULL;
    NEW.signup_ip := NULL;
    NEW.payout_bank_account := NULL;
    NEW.acquisition_source := NULL;
    NEW.first_booking_source := NULL;
    NEW.created_at := now();
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.customer_id IS DISTINCT FROM OLD.customer_id
     OR NEW.is_verified IS DISTINCT FROM OLD.is_verified
     OR NEW.assigned_branch IS DISTINCT FROM OLD.assigned_branch
     OR NEW.referral_code IS DISTINCT FROM OLD.referral_code
     OR NEW.referred_by IS DISTINCT FROM OLD.referred_by
     OR NEW.signup_ip IS DISTINCT FROM OLD.signup_ip
     OR NEW.fraud_score IS DISTINCT FROM OLD.fraud_score
     OR NEW.is_flagged IS DISTINCT FROM OLD.is_flagged
     OR NEW.flagged_reason IS DISTINCT FROM OLD.flagged_reason
     OR NEW.flagged_at IS DISTINCT FROM OLD.flagged_at
     OR NEW.phone_verified IS DISTINCT FROM OLD.phone_verified
     OR NEW.phone_verified_at IS DISTINCT FROM OLD.phone_verified_at
     OR NEW.payout_bank_account IS DISTINCT FROM OLD.payout_bank_account
     OR NEW.acquisition_source IS DISTINCT FROM OLD.acquisition_source
     OR NEW.first_booking_source IS DISTINCT FROM OLD.first_booking_source
  THEN
    RAISE EXCEPTION 'PROFILE_GUARD: kolom ini tidak bisa diubah dari aplikasi' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS a00_guard_profile_self_write ON public.profiles;
CREATE TRIGGER a00_guard_profile_self_write
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_profile_self_write();
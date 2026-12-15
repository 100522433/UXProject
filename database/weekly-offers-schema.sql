-- ============================================================================
-- Navi Wrocławska — Weekly Offers & Saved Offers Supabase Migration
-- ============================================================================

-- 1. supermarket_offers table
CREATE TABLE IF NOT EXISTS public.supermarket_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supermarket_name TEXT NOT NULL,
  supermarket_logo_url TEXT,
  product_name TEXT NOT NULL,
  product_category TEXT NOT NULL,
  product_image_url TEXT,
  quantity TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'pcs',
  reference_price NUMERIC(10, 2),
  discounted_price NUMERIC(10, 2) NOT NULL CHECK (discounted_price >= 0),
  currency TEXT NOT NULL DEFAULT 'PLN',
  discount_percentage NUMERIC(5, 2),
  discount_type TEXT NOT NULL DEFAULT 'Price reduction',
  loyalty_card_required BOOLEAN NOT NULL DEFAULT FALSE,
  loyalty_programme TEXT,
  coupon_activation_required BOOLEAN NOT NULL DEFAULT FALSE,
  minimum_purchase_quantity INTEGER CHECK (minimum_purchase_quantity IS NULL OR minimum_purchase_quantity > 0),
  maximum_purchase_quantity INTEGER CHECK (maximum_purchase_quantity IS NULL OR maximum_purchase_quantity > 0),
  offer_conditions TEXT,
  valid_from DATE NOT NULL,
  valid_until DATE NOT NULL,
  source_url TEXT,
  applicable_location TEXT DEFAULT 'Wrocław, Poland',
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT chk_valid_dates CHECK (valid_until >= valid_from),
  CONSTRAINT chk_reference_price CHECK (reference_price IS NULL OR reference_price >= discounted_price)
);

-- Indexes for fast filtering & sorting
CREATE INDEX IF NOT EXISTS idx_supermarket_offers_active_dates
  ON public.supermarket_offers (is_active, valid_from, valid_until);

CREATE INDEX IF NOT EXISTS idx_supermarket_offers_supermarket
  ON public.supermarket_offers (supermarket_name);

CREATE INDEX IF NOT EXISTS idx_supermarket_offers_category
  ON public.supermarket_offers (product_category);

-- Enable Row Level Security
ALTER TABLE public.supermarket_offers ENABLE ROW LEVEL SECURITY;

-- Public read access for active offers
DROP POLICY IF EXISTS "Public can read active supermarket offers" ON public.supermarket_offers;
CREATE POLICY "Public can read active supermarket offers"
  ON public.supermarket_offers
  FOR SELECT
  USING (is_active = TRUE);

-- Only service_role / authenticated admins can insert, update, delete
-- (In Supabase, service_role bypasses RLS automatically; no public INSERT/UPDATE/DELETE policies)

-- 2. saved_offers table
CREATE TABLE IF NOT EXISTS public.saved_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  offer_id UUID NOT NULL REFERENCES public.supermarket_offers(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_saved_offers_user_offer UNIQUE (user_id, offer_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_offers_user
  ON public.saved_offers (user_id);

ALTER TABLE public.saved_offers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own saved offers" ON public.saved_offers;
CREATE POLICY "Users can view their own saved offers"
  ON public.saved_offers
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own saved offers" ON public.saved_offers;
CREATE POLICY "Users can insert their own saved offers"
  ON public.saved_offers
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own saved offers" ON public.saved_offers;
CREATE POLICY "Users can delete their own saved offers"
  ON public.saved_offers
  FOR DELETE
  USING (auth.uid() = user_id);

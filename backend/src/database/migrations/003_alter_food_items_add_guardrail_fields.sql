-- Migration 003: Alter food_items to add prep_time and cost fields
-- Supports timeline guardrail (prep time) and budget guardrail (cost)

ALTER TABLE food_items
    ADD COLUMN IF NOT EXISTS prep_time_minutes INTEGER DEFAULT 15 CHECK (prep_time_minutes >= 0),
    ADD COLUMN IF NOT EXISTS cost_cents INTEGER CHECK (cost_cents >= 0);

CREATE INDEX IF NOT EXISTS idx_food_items_prep_time ON food_items(prep_time_minutes);

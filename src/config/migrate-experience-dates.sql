-- =============================================================================
-- Migration: Add start_date and end_date to public.experiences & migrate period
-- Run this in the Supabase SQL Editor on existing databases.
-- =============================================================================

BEGIN;

ALTER TABLE public.experiences
    ADD COLUMN IF NOT EXISTS start_date date,
    ADD COLUMN IF NOT EXISTS end_date date;

CREATE INDEX IF NOT EXISTS idx_experiences_dates
    ON public.experiences USING btree (user_id, end_date DESC NULLS FIRST, start_date DESC);

-- Helper function to parse a month-year string (e.g. "Sep 2025", "September 2025", "2025-09", "2025")
CREATE OR REPLACE FUNCTION pg_temp.parse_exp_month_year(raw text)
RETURNS date
LANGUAGE plpgsql
AS $$
DECLARE
    cleaned text := trim(coalesce(raw, ''));
BEGIN
    IF cleaned = '' OR lower(cleaned) IN ('present', 'current', 'now', 'ongoing') THEN
        RETURN NULL;
    END IF;

    -- Format: YYYY-MM or YYYY-MM-DD
    IF cleaned ~ '^\d{4}-\d{2}(-\d{2})?$' THEN
        RETURN to_date(substring(cleaned from 1 for 7) || '-01', 'YYYY-MM-DD');
    END IF;

    -- Format: Mon YYYY (e.g. "Sep 2025")
    IF cleaned ~ '^[A-Za-z]{3}\s+\d{4}$' THEN
        RETURN to_date(cleaned, 'Mon YYYY');
    END IF;

    -- Format: Month YYYY (e.g. "September 2025")
    IF cleaned ~ '^[A-Za-z]+\s+\d{4}$' THEN
        RETURN to_date(cleaned, 'Month YYYY');
    END IF;

    -- Format: YYYY only
    IF cleaned ~ '^\d{4}$' THEN
        RETURN to_date(cleaned || '-01-01', 'YYYY-MM-DD');
    END IF;

    RETURN NULL;
EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
END;
$$;

-- Backfill start_date and end_date from existing `period` strings
UPDATE public.experiences
SET
    start_date = COALESCE(
        start_date,
        pg_temp.parse_exp_month_year(
            split_part(regexp_replace(period, '\s*[–—-]\s*', '|'), '|', 1)
        )
    ),
    end_date = COALESCE(
        end_date,
        CASE
            WHEN period ~ '[–—-]' THEN
                pg_temp.parse_exp_month_year(
                    split_part(regexp_replace(period, '\s*[–—-]\s*', '|'), '|', 2)
                )
            ELSE NULL
        END
    )
WHERE period IS NOT NULL AND start_date IS NULL;

COMMIT;

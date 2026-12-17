const MONTHS_SHORT = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

const MONTH_NAME_TO_INDEX: Record<string, number> = {
    jan: 0, january: 0,
    feb: 1, february: 1,
    mar: 2, march: 2,
    apr: 3, april: 3,
    may: 4,
    jun: 5, june: 5,
    jul: 6, july: 6,
    aug: 7, august: 7,
    sep: 8, sept: 8, september: 8,
    oct: 9, october: 9,
    nov: 10, november: 10,
    dec: 11, december: 11,
};

/**
 * Normalizes a date string ("YYYY-MM" or "YYYY-MM-DD") to "YYYY-MM".
 */
export function toMonthValue(dateStr?: string | null): string {
    if (!dateStr) return "";
    const match = dateStr.trim().match(/^(\d{4})-(\d{2})/);
    return match ? `${match[1]}-${match[2]}` : "";
}

/**
 * Converts a "YYYY-MM" (or "YYYY-MM-DD") string into a PostgreSQL `date` string ("YYYY-MM-01"),
 * or null when empty.
 */
export function toPostgresDate(dateStr?: string | null): string | null {
    const monthVal = toMonthValue(dateStr);
    return monthVal ? `${monthVal}-01` : null;
}

/**
 * Formats "YYYY-MM" or "YYYY-MM-DD" into "Mon YYYY" (e.g. "Sep 2025").
 */
export function formatMonthYear(dateStr?: string | null): string {
    const monthVal = toMonthValue(dateStr);
    if (!monthVal) return "";
    const [yearStr, monthStr] = monthVal.split("-");
    const monthIdx = parseInt(monthStr, 10) - 1;
    if (monthIdx < 0 || monthIdx > 11) return "";
    return `${MONTHS_SHORT[monthIdx]} ${yearStr}`;
}

/**
 * Formats start_date and end_date into a display period like "Sep 2025 – Present",
 * falling back to `fallbackPeriod` when `startDate` is not set.
 */
export function formatExperiencePeriod(
    startDate?: string | null,
    endDate?: string | null,
    fallbackPeriod?: string | null
): string {
    const startFormatted = formatMonthYear(startDate);
    if (!startFormatted) {
        return fallbackPeriod?.trim() || "";
    }
    const endFormatted = formatMonthYear(endDate);
    return `${startFormatted} – ${endFormatted || "Present"}`;
}

function parseSingleMonthYear(raw?: string | null): string | null {
    const cleaned = (raw || "").trim();
    if (!cleaned || /^(present|current|now|ongoing)$/i.test(cleaned)) {
        return null;
    }

    const isoMatch = cleaned.match(/^(\d{4})-(\d{2})(?:-\d{2})?$/);
    if (isoMatch) {
        return `${isoMatch[1]}-${isoMatch[2]}-01`;
    }

    const textMatch = cleaned.match(/^([A-Za-z]+)\s+(\d{4})$/);
    if (textMatch) {
        const monthIdx = MONTH_NAME_TO_INDEX[textMatch[1].toLowerCase()];
        if (monthIdx !== undefined) {
            const mm = String(monthIdx + 1).padStart(2, "0");
            return `${textMatch[2]}-${mm}-01`;
        }
    }

    const yearMatch = cleaned.match(/^(\d{4})$/);
    if (yearMatch) {
        return `${yearMatch[1]}-01-01`;
    }

    return null;
}

/**
 * Parses a legacy `period` string (e.g. "Sep 2025 – Present") into Postgres date strings.
 */
export function parsePeriodToDates(period?: string | null): {
    start_date: string | null;
    end_date: string | null;
} {
    if (!period) return { start_date: null, end_date: null };
    const parts = period.split(/\s*[–—-]\s*/);
    const start_date = parseSingleMonthYear(parts[0]);
    const end_date = parts.length > 1 ? parseSingleMonthYear(parts[1]) : null;
    return { start_date, end_date };
}

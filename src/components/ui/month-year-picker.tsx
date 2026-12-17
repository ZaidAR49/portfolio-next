'use client';

import { useState, useRef, useEffect } from 'react';
import { FaCalendarAlt, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { formatMonthYear, toMonthValue } from '@/lib/utils/experience-date';

const MONTHS = [
    'Jan', 'Feb', 'Mar', 'Apr',
    'May', 'Jun', 'Jul', 'Aug',
    'Sep', 'Oct', 'Nov', 'Dec',
] as const;

interface MonthYearPickerProps {
    value?: string | null;
    onChange: (value: string) => void;
    disabled?: boolean;
    placeholder?: string;
    hasError?: boolean;
}

export function MonthYearPicker({
    value,
    onChange,
    disabled = false,
    placeholder = 'Select month & year',
    hasError = false,
}: MonthYearPickerProps) {
    const normalized = toMonthValue(value);
    const currentYear = new Date().getFullYear();

    const parsedYear = normalized ? parseInt(normalized.split('-')[0], 10) : currentYear;
    const parsedMonth = normalized ? parseInt(normalized.split('-')[1], 10) - 1 : -1;

    const [isOpen, setIsOpen] = useState(false);
    const [viewYear, setViewYear] = useState<number>(parsedYear);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen]);

    const handleSelectMonth = (monthIndex: number) => {
        const mm = String(monthIndex + 1).padStart(2, '0');
        onChange(`${viewYear}-${mm}`);
        setIsOpen(false);
    };

    const displayLabel = normalized ? formatMonthYear(normalized) : '';

    return (
        <div ref={containerRef} className="relative">
            <button
                type="button"
                disabled={disabled}
                onClick={() => {
                    if (disabled) return;
                    if (!isOpen && normalized) {
                        setViewYear(parseInt(normalized.split('-')[0], 10));
                    }
                    setIsOpen((prev) => !prev);
                }}
                className={`w-full flex items-center justify-between gap-3 bg-elevated border rounded-xl px-4 py-3 text-left transition-all ${
                    disabled
                        ? 'opacity-50 cursor-not-allowed border-border text-muted'
                        : isOpen
                        ? 'border-primary ring-1 ring-primary text-foreground'
                        : hasError
                        ? 'border-red-500 text-foreground'
                        : 'border-border hover:border-primary/50 text-foreground'
                }`}
            >
                <span className={displayLabel ? 'text-foreground font-medium' : 'text-muted'}>
                    {displayLabel || placeholder}
                </span>
                <FaCalendarAlt className={`text-sm flex-shrink-0 ${disabled ? 'text-muted' : 'text-primary'}`} />
            </button>

            {isOpen && !disabled && (
                <div className="absolute left-0 mt-2 w-full min-w-[260px] z-50 bg-surface border border-border rounded-2xl p-4 shadow-2xl">
                    <div className="flex items-center justify-between mb-3">
                        <button
                            type="button"
                            onClick={() => setViewYear((y) => y - 1)}
                            className="p-2 rounded-lg text-muted hover:text-foreground hover:bg-elevated transition-colors"
                            aria-label="Previous year"
                        >
                            <FaChevronLeft size={12} />
                        </button>
                        <span className="text-sm font-bold text-foreground tracking-wide">
                            {viewYear}
                        </span>
                        <button
                            type="button"
                            onClick={() => setViewYear((y) => y + 1)}
                            className="p-2 rounded-lg text-muted hover:text-foreground hover:bg-elevated transition-colors"
                            aria-label="Next year"
                        >
                            <FaChevronRight size={12} />
                        </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                        {MONTHS.map((month, idx) => {
                            const isSelected = parsedYear === viewYear && parsedMonth === idx;
                            return (
                                <button
                                    key={month}
                                    type="button"
                                    onClick={() => handleSelectMonth(idx)}
                                    className={`py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
                                        isSelected
                                            ? 'bg-primary text-inverse shadow-md'
                                            : 'bg-elevated/60 text-foreground hover:bg-primary/15 hover:text-primary'
                                    }`}
                                >
                                    {month}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

import { useEffect, useState } from "react";

const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function formatRelativeTime(dateIso: string, now: number = Date.now()): string {
    const then = new Date(dateIso).getTime();
    if (Number.isNaN(then)) {
        return "unknown time";
    }
    const diff = then - now;

    const units: [Intl.RelativeTimeFormatUnit, number][] = [
        ["year", 1000 * 60 * 60 * 24 * 365],
        ["month", 1000 * 60 * 60 * 24 * 30],
        ["day", 1000 * 60 * 60 * 24],
        ["hour", 1000 * 60 * 60],
        ["minute", 1000 * 60],
        ["second", 1000]
    ];

    for (const [unit, ms] of units) {
        const value = diff / ms;
        if (Math.abs(value) > 1) {
            return formatter.format(Math.round(value), unit);
        }
    }

    return "just now";
}

export function useRelativeTimeNow(refreshMs = 60_000): number {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const id = window.setInterval(() => {
            setNow(Date.now());
        }, refreshMs);
        return () => window.clearInterval(id);
    }, [refreshMs]);

    return now;
}

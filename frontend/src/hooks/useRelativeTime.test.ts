import { describe, expect, it, vi } from "vitest";

import { formatRelativeTime } from "./useRelativeTime";

describe("formatRelativeTime", () => {
    it("returns 'just now' for near identical timestamps", () => {
        const now = new Date().toISOString();
        expect(formatRelativeTime(now)).toBe("just now");
    });

    it("handles past dates", () => {
        vi.useFakeTimers();
        const now = Date.now();
        vi.setSystemTime(now);
        const twoHoursAgo = new Date(now - 1000 * 60 * 60 * 2).toISOString();
        expect(formatRelativeTime(twoHoursAgo)).toBe("2 hours ago");
        vi.useRealTimers();
    });

    it("handles future dates", () => {
        vi.useFakeTimers();
        const now = Date.now();
        vi.setSystemTime(now);
        const inTenMinutes = new Date(now + 1000 * 60 * 10).toISOString();
        expect(formatRelativeTime(inTenMinutes)).toBe("in 10 minutes");
        vi.useRealTimers();
    });
});

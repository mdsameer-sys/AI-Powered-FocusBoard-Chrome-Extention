import { describe, expect, it } from "vitest";
import { getTimeGreeting } from "../src/components/Greeting";
import { formatDate, formatTime } from "../src/components/Clock";
import { DEFAULT_STATE, mergeWithDefaults } from "../src/services/storage";

describe("Phase 1 — Storage Defaults", () => {
  it("uses MD Sameer as the default profile name", () => {
    expect(DEFAULT_STATE.profile.name).toBe("MD Sameer");
    const merged = mergeWithDefaults(undefined);
    expect(merged.profile.name).toBe("MD Sameer");
    expect(merged.focusMode.enabled).toBe(false);
    expect(merged.clockSettings).toEqual({
      format: "12-hour",
      showSeconds: false,
      showDate: true
    });
  });

  it("falls back to MD Sameer when stored profile name is blank", () => {
    const merged = mergeWithDefaults({ profile: { name: "   " } });
    expect(merged.profile.name).toBe("MD Sameer");
  });
});

describe("Phase 1 — Greeting Time Buckets", () => {
  it("returns Good morning from 5:00 AM to 11:59 AM", () => {
    expect(getTimeGreeting(5)).toBe("Good morning");
    expect(getTimeGreeting(11)).toBe("Good morning");
  });

  it("returns Good afternoon from 12:00 PM to 4:59 PM", () => {
    expect(getTimeGreeting(12)).toBe("Good afternoon");
    expect(getTimeGreeting(16)).toBe("Good afternoon");
  });

  it("returns Good evening from 5:00 PM to 8:59 PM", () => {
    expect(getTimeGreeting(17)).toBe("Good evening");
    expect(getTimeGreeting(20)).toBe("Good evening");
  });

  it("returns Welcome back from 9:00 PM to 4:59 AM", () => {
    expect(getTimeGreeting(21)).toBe("Welcome back");
    expect(getTimeGreeting(0)).toBe("Welcome back");
    expect(getTimeGreeting(4)).toBe("Welcome back");
  });
});

describe("Phase 1 — Clock Formatting", () => {
  const sampleDate = new Date(2026, 11, 4, 18, 5, 9);

  it("formats 12-hour and 24-hour times with optional seconds", () => {
    const t24 = formatTime(sampleDate, { format: "24-hour", showSeconds: false });
    const t24Sec = formatTime(sampleDate, { format: "24-hour", showSeconds: true });
    expect(t24).toContain("18");
    expect(t24).toContain("05");
    expect(t24Sec).toContain("09");

    const t12 = formatTime(sampleDate, { format: "12-hour", showSeconds: false });
    expect(t12).toContain("05");
  });

  it("formats a non-empty local date string", () => {
    const label = formatDate(sampleDate);
    expect(label.length).toBeGreaterThan(5);
    expect(label).toContain("2026");
  });
});

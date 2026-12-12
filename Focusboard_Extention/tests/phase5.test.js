import { describe, expect, it } from "vitest";
import { getFocusDashboardUrl } from "../src/pages/BlockedPage";
import {
  buildDynamicBlockingRules,
  MOTIVATIONAL_MESSAGES,
  parseBlockedDomainParam,
  selectMotivationalMessage
} from "../src/services/blocking";

describe("Phase 5 — Motivational Blocked Page & Safe Redirects", () => {
  it("exposes both exact PRD motivational messages", () => {
    expect(MOTIVATIONAL_MESSAGES).toEqual([
      "There Is No Tomorrow.",
      "Be disciplined: do what you hate to do, but do it like you love it."
    ]);

    expect(selectMotivationalMessage(0.1)).toBe(MOTIVATIONAL_MESSAGES[0]);
    expect(selectMotivationalMessage(0.8)).toBe(MOTIVATIONAL_MESSAGES[1]);
  });

  it("parses valid domain query parameters and rejects unsafe values", () => {
    expect(parseBlockedDomainParam("?domain=instagram.com")).toBe(
      "instagram.com"
    );
    expect(parseBlockedDomainParam("?domain=www.youtube.com")).toBe(
      "youtube.com"
    );
    expect(parseBlockedDomainParam("")).toBeNull();
    expect(parseBlockedDomainParam("?domain=")).toBeNull();
    expect(
      parseBlockedDomainParam("?domain=%3Cscript%3Ealert(1)%3C%2Fscript%3E")
    ).toBeNull();
    expect(
      parseBlockedDomainParam("?domain=javascript:alert(1)")
    ).toBeNull();
  });

  it("generates loop-safe main_frame redirects to blocked.html", () => {
    const rules = buildDynamicBlockingRules(
      { enabled: true },
      [
        { id: "1", domain: "youtube.com", enabled: true, createdAt: 1 },
        { id: "2", domain: "reddit.com", enabled: true, createdAt: 2 }
      ]
    );

    expect(rules).toHaveLength(4);
    expect(rules[0].action).toEqual({
      type: "redirect",
      redirect: { extensionPath: "/blocked.html?domain=youtube.com" }
    });
    expect(rules[0].condition.resourceTypes).toEqual(["main_frame"]);
    expect(rules[2].action).toEqual({
      type: "redirect",
      redirect: { extensionPath: "/blocked.html?domain=reddit.com" }
    });
    expect(rules[1].action.type).toBe("block");
    expect(rules[3].action.type).toBe("block");
  });

  it("resolves safe Return to Focus Dashboard URL without external redirects", () => {
    const mockChrome = {
      runtime: {
        getURL: (path) => `chrome-extension://abcdef/${path}`
      }
    };

    expect(getFocusDashboardUrl(mockChrome)).toBe(
      "chrome-extension://abcdef/index.html"
    );
    expect(getFocusDashboardUrl(undefined)).toBe("index.html");
  });
});

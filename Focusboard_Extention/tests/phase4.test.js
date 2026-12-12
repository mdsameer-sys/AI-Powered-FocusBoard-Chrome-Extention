import { describe, expect, it, vi } from "vitest";
import { reconcileBlockingRules } from "../background";
import {
  buildDynamicBlockingRules,
  createBlocklistEntry,
  DEFAULT_SUGGESTIONS,
  isDuplicateDomain,
  normalizeDomainInput
} from "../src/services/blocking";
import { DEFAULT_STATE } from "../src/services/storage";

describe("Phase 4 — Domain Normalization & Validation", () => {
  it("normalizes bare domains, www prefixes, and full URLs", () => {
    expect(normalizeDomainInput("instagram.com")).toEqual({
      valid: true,
      domain: "instagram.com"
    });
    expect(normalizeDomainInput("  WWW.YouTube.COM  ")).toEqual({
      valid: true,
      domain: "youtube.com"
    });
    expect(
      normalizeDomainInput("https://www.reddit.com/r/example?sort=top")
    ).toEqual({
      valid: true,
      domain: "reddit.com"
    });
    expect(normalizeDomainInput("https://help.instagram.com/123")).toEqual({
      valid: true,
      domain: "help.instagram.com"
    });
  });

  it("rejects unsupported protocols and invalid hostnames", () => {
    expect(normalizeDomainInput("").valid).toBe(false);
    expect(normalizeDomainInput("   ").valid).toBe(false);
    expect(normalizeDomainInput("chrome://extensions").valid).toBe(false);
    expect(normalizeDomainInput("file:///C:/test.html").valid).toBe(false);
    expect(normalizeDomainInput("javascript:alert(1)").valid).toBe(false);
    expect(normalizeDomainInput("ftp://example.com").valid).toBe(false);
    expect(normalizeDomainInput("localhost").valid).toBe(false);
    expect(normalizeDomainInput("127.0.0.1").valid).toBe(false);
    expect(normalizeDomainInput("not a domain").valid).toBe(false);
    expect(normalizeDomainInput("-bad.com").valid).toBe(false);
  });

  it("prevents duplicates after normalization and supports edit exclusion", () => {
    const first = createBlocklistEntry("instagram.com", []);
    expect(() =>
      createBlocklistEntry("https://www.instagram.com/reels", [first])
    ).toThrow(/already in your blocklist/i);

    const second = createBlocklistEntry("youtube.com", [first]);
    expect(isDuplicateDomain([first, second], "instagram.com", first.id)).toBe(
      false
    );
    expect(isDuplicateDomain([first, second], "youtube.com", first.id)).toBe(
      true
    );
  });

  it("includes all 10 PRD default suggestions", () => {
    const domains = DEFAULT_SUGGESTIONS.map((item) => item.domain);
    expect(domains).toEqual([
      "instagram.com",
      "youtube.com",
      "linkedin.com",
      "reddit.com",
      "facebook.com",
      "x.com",
      "pinterest.com",
      "netflix.com",
      "twitch.tv",
      "snapchat.com"
    ]);
  });
});

describe("Phase 4 — Dynamic Rule Builder & Service Worker Reconciliation", () => {
  it("defaults Focus Mode to OFF", () => {
    expect(DEFAULT_STATE.focusMode.enabled).toBe(false);
  });

  it("returns zero rules when Focus Mode is OFF", () => {
    const blocklist = [
      { id: "1", domain: "instagram.com", enabled: true, createdAt: 1 }
    ];
    expect(buildDynamicBlockingRules({ enabled: false }, blocklist)).toEqual(
      []
    );
  });

  it("builds rules only for enabled entries and respects maxRules limit", () => {
    const blocklist = [
      { id: "1", domain: "instagram.com", enabled: true, createdAt: 1 },
      { id: "2", domain: "youtube.com", enabled: false, createdAt: 2 },
      { id: "3", domain: "reddit.com", enabled: true, createdAt: 3 },
      { id: "4", domain: "x.com", enabled: true, createdAt: 4 }
    ];

    const rules = buildDynamicBlockingRules({ enabled: true }, blocklist, 2);
    expect(rules).toHaveLength(2);
    expect(rules[0]).toEqual({
      id: 1,
      priority: 2,
      action: {
        type: "redirect",
        redirect: { extensionPath: "/blocked.html?domain=instagram.com" }
      },
      condition: {
        requestDomains: ["instagram.com"],
        resourceTypes: ["main_frame"]
      }
    });
    expect(rules[1]).toEqual({
      id: 2,
      priority: 1,
      action: { type: "block" },
      condition: {
        requestDomains: ["instagram.com"],
        resourceTypes: [
          "sub_frame",
          "script",
          "xmlhttprequest",
          "media",
          "websocket",
          "other"
        ]
      }
    });
  });

  it("reconciles stale Chrome dynamic rules on ON and clears all rules on OFF", async () => {
    let stored = {
      focusMode: { enabled: true },
      blocklist: [
        { id: "1", domain: "instagram.com", enabled: true, createdAt: 1 },
        { id: "2", domain: "youtube.com", enabled: false, createdAt: 2 }
      ]
    };
    let activeRules = [{ id: 99 }, { id: 100 }];

    const mockChrome = {
      storage: {
        local: {
          get: vi.fn(async () => stored)
        }
      },
      declarativeNetRequest: {
        MAX_NUMBER_OF_DYNAMIC_RULES: 5000,
        getDynamicRules: vi.fn(async () => activeRules),
        updateDynamicRules: vi.fn(async ({ removeRuleIds, addRules }) => {
          activeRules = activeRules
            .filter((r) => !removeRuleIds.includes(r.id))
            .concat(addRules);
        })
      }
    };

    const resOn = await reconcileBlockingRules(mockChrome);
    expect(resOn).toEqual({ removed: 2, added: 2 });
    expect(activeRules).toHaveLength(2);
    expect(activeRules[0].action.type).toBe("redirect");
    expect(activeRules[0].condition.requestDomains).toEqual(["instagram.com"]);

    stored = { ...stored, focusMode: { enabled: false } };
    const resOff = await reconcileBlockingRules(mockChrome);
    expect(resOff).toEqual({ removed: 2, added: 0 });
    expect(activeRules).toEqual([]);
  });
});

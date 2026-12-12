import { useState } from "react";
import {
  parseBlockedDomainParam,
  selectMotivationalMessage
} from "../services/blocking";
import "../styles/blocked.css";

/**
 * Resolves the safe, extension-owned Focus Dashboard URL for return navigation.
 * @param {typeof chrome} [api]
 * @returns {string}
 */
export function getFocusDashboardUrl(api = globalThis.chrome) {
  if (api?.runtime && typeof api.runtime.getURL === "function") {
    return api.runtime.getURL("index.html");
  }
  return "index.html";
}

/**
 * Extension-owned motivational interstitial shown when Focus Mode blocks a website.
 */
export function BlockedPage({ search = globalThis.window?.location?.search ?? "" }) {
  const blockedDomain = parseBlockedDomainParam(search);
  const [message] = useState(() => selectMotivationalMessage());

  const handleReturnToDashboard = () => {
    const targetUrl = getFocusDashboardUrl();
    // Replace history entry so navigating back does not loop into the blocked domain.
    window.location.replace(targetUrl);
  };

  return (
    <div className="blocked-page">
      <div className="blocked-page__backdrop" aria-hidden="true" />
      <div className="blocked-page__aura" aria-hidden="true" />

      <main className="blocked-card" aria-label="Website blocked by Focus Mode">
        <div className="blocked-card__badge">
          <span className="blocked-card__dot" aria-hidden="true" />
          <span>Focus Mode Active</span>
        </div>

        <h1 className="blocked-card__quote">&ldquo;{message}&rdquo;</h1>

        <p className="blocked-card__context">
          {blockedDomain ? (
            <>
              <span className="blocked-card__domain">{blockedDomain}</span>
              <span>is blocked while Focus Mode is active.</span>
            </>
          ) : (
            <span>This website is blocked while Focus Mode is active.</span>
          )}
        </p>

        <div className="blocked-card__actions">
          <button
            type="button"
            className="blocked-card__return-btn"
            onClick={handleReturnToDashboard}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Return to Focus Dashboard</span>
          </button>
        </div>
      </main>
    </div>
  );
}

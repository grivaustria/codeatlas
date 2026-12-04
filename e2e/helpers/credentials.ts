// The owner E2E signs in as (docs/ai/06-e2e.md §3). Values come from the environment, never from the repo;
// playwright.config.ts refuses to start without them.
export const OWNER = {
  userName: process.env.E2E_OWNER_USERNAME ?? '',
  password: process.env.E2E_OWNER_PASSWORD ?? '',
};

/** The API Playwright starts (playwright.config.ts). */
export const API_URL = 'http://localhost:5100';

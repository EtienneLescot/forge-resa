import { defineConfig, devices } from "@playwright/test";

// En CI, les scénarios sont joués sur la preview (BASE_URL). Sur le poste, sur un serveur local
// branché à une base PGlite en mémoire. Les deux serveurs ne sont jamais réutilisés : un port déjà
// pris fait échouer la commande, plutôt que de migrer une base qui n'est pas celle des tests.
const baseURL = process.env.BASE_URL;
const local = !baseURL;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  use: {
    baseURL: baseURL ?? "http://localhost:3100",
    video: "on",
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: local
    ? [
        {
          command: "npm run db:local",
          port: 5499,
          reuseExistingServer: false,
        },
        {
          command: "npm run db:migrate && npx next dev --port 3100",
          url: "http://localhost:3100/api/sante",
          reuseExistingServer: false,
          timeout: 120_000,
          env: {
            DATABASE_URL:
              "postgres://postgres:postgres@localhost:5499/postgres?sslmode=disable",
          },
        },
      ]
    : undefined,
});

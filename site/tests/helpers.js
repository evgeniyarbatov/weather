import fs from "node:fs/promises"
import path from "node:path"
import process from "node:process"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"
import { build, preview } from "vite"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
export const HOUR = 60 * 60 * 1000
export const screenshotDir = path.join(root, "test-results", "screenshots")

// Builds the production bundle with fake AWS settings and serves it.
// Each test file passes its own name so they can run side by side.
export const startSite = async (name) => {
  process.env.VITE_AWS_REGION = "ap-southeast-1"
  process.env.VITE_TABLE_NAME = "test-table"
  process.env.VITE_COGNITO_IDENTITY_POOL_ID = "ap-southeast-1:test-pool"
  const config = {
    root,
    logLevel: "warn",
    build: { outDir: path.join("test-results", `dist-${name}`), emptyOutDir: true },
  }
  await build(config)
  const server = await preview(config)
  const browser = await chromium.launch()
  await fs.mkdir(screenshotDir, { recursive: true })
  return {
    browser,
    url: server.resolvedUrls.local[0],
    stop: async () => {
      await browser.close()
      await server.close()
    },
  }
}

// Fakes Cognito and DynamoDB. `backend.readings` is what the table holds;
// `backend.fails` makes every AWS call fail.
export const openPage = async (site, { backend, cached, ...options }) => {
  const context = await site.browser.newContext(options)
  const page = await context.newPage()
  await page.route(/googletagmanager/, (route) => route.abort())
  await page.route(/amazonaws\.com/, async (route) => {
    if (backend.fails) return route.abort()
    const request = route.request()
    const target = request.headers()["x-amz-target"] ?? ""
    let json = {}
    if (target.endsWith(".GetId")) json = { IdentityId: "test" }
    if (target.endsWith(".GetCredentialsForIdentity")) {
      json = {
        IdentityId: "test",
        Credentials: {
          AccessKeyId: "test",
          SecretKey: "test",
          SessionToken: "test",
          Expiration: Date.now() / 1000 + 3600,
        },
      }
    }
    if (target.endsWith(".Scan")) {
      backend.scan = request.postDataJSON()
      json = {
        Items: backend.readings.map(({ time, feelsLike }) => ({
          timestamp: { S: new Date(time).toISOString() },
          main_feels_like: { N: String(feelsLike) },
        })),
      }
    }
    return route.fulfill({
      json,
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
      },
    })
  })
  if (cached) {
    await page.addInitScript((value) => {
      localStorage.setItem("weather-readings", value)
    }, typeof cached === "string" ? cached : JSON.stringify(cached))
  }
  await page.goto(site.url)
  return page
}

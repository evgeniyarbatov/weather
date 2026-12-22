import { after, before, describe, test } from "node:test"
import assert from "node:assert/strict"
import { HOUR, openPage, startSite } from "./helpers.js"

let site
before(async () => {
  site = await startSite("behaviour")
})
after(() => site?.stop())

const digits = (text) => `.digits:text-is("${text}")`
const readingsNow = (feelsLike, yesterday) => [
  { time: Date.now(), feelsLike },
  { time: Date.now() - 24 * HOUR, feelsLike: yesterday },
]

describe("behaviour", { concurrency: 4 }, () => {
  test("first visit loads from AWS, labels the number and saves it", async () => {
    const backend = { readings: readingsNow(37, 35) }
    const page = await openPage(site, { backend })
    await page.waitForSelector(digits("37°"))
    assert.equal(await page.textContent(".caption"), "2° warmer than this time yesterday")
    assert.equal(await page.title(), "Feels like 37°")
    assert.equal(await page.getAttribute(".digits", "aria-label"), "Feels like 37°")
    assert.equal(backend.scan.TableName, "test-table")
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("weather-readings")))
    assert.deepEqual(saved.map(({ feelsLike }) => feelsLike), [37, 35])
    await page.context().close()
  })

  test("saved reading survives a failed load", async () => {
    const page = await openPage(site, {
      backend: { fails: true },
      cached: [{ time: Date.now() - 5 * HOUR, feelsLike: 31 }],
    })
    await page.waitForSelector(digits("31°"))
    await page.waitForTimeout(3000)
    assert.equal(await page.textContent(".digits"), "31°")
    assert.match(await page.textContent(".caption"), /^Reading from /)
    await page.context().close()
  })

  test("fresh data replaces the saved reading", async () => {
    const page = await openPage(site, {
      backend: { readings: readingsNow(37, 37) },
      cached: [{ time: Date.now() - 5 * HOUR, feelsLike: 31 }],
    })
    await page.waitForSelector(digits("37°"))
    assert.equal(await page.textContent(".caption"), "Same as this time yesterday")
    await page.context().close()
  })

  test("a damaged cache is ignored", async () => {
    const page = await openPage(site, {
      backend: { readings: readingsNow(37, 35) },
      cached: "{not json",
    })
    await page.waitForSelector(digits("37°"))
    await page.context().close()
  })

  test("coming back to the page refreshes it", async () => {
    const backend = { readings: readingsNow(37, 35) }
    const page = await openPage(site, { backend })
    await page.waitForSelector(digits("37°"))
    backend.readings = readingsNow(33, 35)
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")))
    await page.waitForSelector(digits("33°"))
    assert.equal(await page.textContent(".caption"), "2° cooler than this time yesterday")
    await page.context().close()
  })

  test("says so quietly when there is nothing to show", async () => {
    for (const backend of [{ fails: true }, { readings: [] }]) {
      const page = await openPage(site, { backend })
      await page.waitForSelector('.caption:text-is("No reading")')
      assert.equal(await page.locator(".digits").count(), 0)
      await page.context().close()
    }
  })
})

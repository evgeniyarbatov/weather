import { after, before, describe, test } from "node:test"
import assert from "node:assert/strict"
import path from "node:path"
import { HOUR, openPage, screenshotDir, startSite } from "./helpers.js"

const viewports = {
  "small-phone": { width: 320, height: 568 },
  phone: { width: 390, height: 844 },
  "phone-landscape": { width: 844, height: 390 },
  desktop: { width: 1440, height: 900 },
}

// Latest reading, plus the coolest and hottest of the last two days.
const cases = {
  hot: { latest: 38.6, low: 25.5, high: 38.6, text: "39°", weight: "900" },
  mild: { latest: 32.05, low: 25.5, high: 38.6, text: "32°", weight: "550" },
  cool: { latest: 25.5, low: 25.5, high: 38.6, text: "26°", weight: "200" },
  "single-digit": { latest: 7, low: 2, high: 12, text: "7°", weight: "550" },
  negative: { latest: -15, low: -15, high: -4, text: "\u221215°", weight: "200" },
}

let site
before(async () => {
  site = await startSite("layout")
})
after(() => site?.stop())

const measure = (page) =>
  page.evaluate(() => {
    const caption = document.querySelector(".caption")
    const digits = document.querySelector(".digits")
    const box = digits.getBoundingClientRect()
    const root = document.documentElement
    return {
      scrolls: root.scrollHeight > innerHeight || root.scrollWidth > innerWidth,
      left: box.left,
      right: innerWidth - box.right,
      top: box.top,
      gap: caption.getBoundingClientRect().top - box.bottom,
      fill: Math.max(box.width / innerWidth / 0.9, box.height / innerHeight / 0.55),
      captionHeight: caption.offsetHeight / parseFloat(getComputedStyle(caption).fontSize),
      weight: getComputedStyle(digits).fontWeight,
      background: getComputedStyle(root).backgroundColor,
      fonts: [...document.fonts].map((font) => `${font.family} ${font.status}`),
    }
  })

const assertFits = (layout) => {
  assert.equal(layout.scrolls, false)
  assert.ok(layout.left >= 0 && layout.right >= 0 && layout.top >= 0, "digits stay on screen")
  assert.ok(Math.abs(layout.left - layout.right) < 2, "digits are centred")
  assert.ok(layout.captionHeight < 1.5, "caption stays on one line")
  assert.ok(layout.gap > 0, "digits clear the caption")
  assert.ok(Math.abs(layout.fill - 1) < 0.02, `digits fill their space, got ${layout.fill}`)
}

describe("layout", { concurrency: 4 }, () => {
  for (const [viewportName, viewport] of Object.entries(viewports)) {
    for (const [caseName, expected] of Object.entries(cases)) {
      test(`${viewportName}, ${caseName}`, async () => {
        const now = Date.now()
        const readings = [
          { time: now, feelsLike: expected.latest },
          { time: now - 12 * HOUR, feelsLike: expected.low },
          { time: now - 24 * HOUR, feelsLike: expected.latest },
          { time: now - 30 * HOUR, feelsLike: expected.high },
        ]
        // Dark mode is on throughout: the page must stay white.
        const page = await openPage(site, {
          backend: { readings },
          cached: readings,
          viewport,
          colorScheme: "dark",
        })
        await page.waitForSelector(".digits.ready")
        await page.waitForTimeout(700) // fade-in

        assert.equal(await page.textContent(".digits"), expected.text)
        const layout = await measure(page)
        assertFits(layout)
        assert.equal(layout.weight, expected.weight)
        assert.equal(layout.background, "rgb(255, 255, 255)")
        assert.ok(layout.fonts.some((font) => /Inter Digits"? loaded/.test(font)), "font loads")

        await page.screenshot({ path: path.join(screenshotDir, `${viewportName}-${caseName}.png`) })
        await page.context().close()
      })
    }
  }

  test("refits when the phone rotates", async () => {
    const readings = [{ time: Date.now(), feelsLike: 37 }]
    const page = await openPage(site, { backend: { readings }, viewport: viewports.phone })
    await page.waitForSelector(".digits.ready")
    assertFits(await measure(page))
    await page.setViewportSize(viewports["phone-landscape"])
    await page.waitForTimeout(200)
    assertFits(await measure(page))
    await page.context().close()
  })
})

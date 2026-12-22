import { test } from "node:test"
import assert from "node:assert/strict"
import {
  MAX_WEIGHT,
  MIN_WEIGHT,
  caption,
  digitWeight,
  findYesterday,
  formatDegrees,
  toReadings,
} from "../src/utils.js"

const HOUR = 60 * 60 * 1000
const NOW = Date.parse("2026-12-22T17:30:00+07:00")
const at = (hoursAgo, feelsLike) => ({ time: NOW - hoursAgo * HOUR, feelsLike })

test("toReadings sorts newest first and drops unusable items", () => {
  const readings = toReadings([
    { timestamp: "2026-12-22T16:30:00+07:00", main_feels_like: 36 },
    { timestamp: "2026-12-22T17:30:00+07:00", main_feels_like: "37.05" },
    { timestamp: "2026-12-22T15:30:00+07:00" },
    { timestamp: "nonsense", main_feels_like: 30 },
  ])
  assert.deepEqual(readings, [at(0, 37.05), at(1, 36)])
})

test("findYesterday picks the closest reading, or none if there is a gap", () => {
  assert.deepEqual(findYesterday([at(0, 37), at(23, 1), at(24.1, 2), at(25, 3)]), at(24.1, 2))
  assert.equal(findYesterday([at(0, 37), at(22, 30), at(26, 30)]), null)
  assert.equal(findYesterday([at(0, 37)]), null)
})

test("digitWeight spans the 48 hour range", () => {
  assert.equal(digitWeight([at(0, 25), at(5, 38)]), MIN_WEIGHT)
  assert.equal(digitWeight([at(0, 38), at(5, 25)]), MAX_WEIGHT)
  assert.equal(digitWeight([at(0, 30), at(5, 20), at(9, 40)]), 550)
  assert.equal(digitWeight([at(0, 30)]), 550)
  assert.equal(digitWeight([at(0, 38), at(5, 25), at(60, 50)]), MAX_WEIGHT)
})

test("formatDegrees rounds and handles negatives", () => {
  assert.equal(formatDegrees(37.05), "37°")
  assert.equal(formatDegrees(-5.4), "\u22125°")
  assert.equal(formatDegrees(-0.3), "0°")
})

test("caption compares with yesterday", () => {
  assert.equal(caption([at(0, 37), at(24, 35.2)], NOW), "2° warmer than this time yesterday")
  assert.equal(caption([at(0, 34), at(24, 35.2)], NOW), "1° cooler than this time yesterday")
  assert.equal(caption([at(0, 35), at(24, 35.2)], NOW), "Same as this time yesterday")
  assert.equal(caption([at(0, 35)], NOW), "")
})

test("caption shows Saigon time when the reading is old", () => {
  const readings = [at(0, 37), at(24, 35)]
  assert.equal(caption(readings, NOW + 1.9 * HOUR), "2° warmer than this time yesterday")
  assert.match(caption(readings, NOW + 3 * HOUR), /^Reading from 5\sPM$/)
  assert.match(caption(readings, NOW + 30 * HOUR), /^Reading from Dec 22, 5\sPM$/)
})

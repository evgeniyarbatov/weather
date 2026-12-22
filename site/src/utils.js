const HOUR = 60 * 60 * 1000
const TIME_ZONE = "Asia/Ho_Chi_Minh"

export const MIN_WEIGHT = 200
export const MAX_WEIGHT = 900

// DynamoDB items -> [{ time, feelsLike }], newest first.
export const toReadings = (items) =>
  items
    .map((item) => ({
      time: Date.parse(item.timestamp),
      feelsLike: Number(item.main_feels_like ?? NaN),
    }))
    .filter(({ time, feelsLike }) => Number.isFinite(time) && Number.isFinite(feelsLike))
    .sort((a, b) => b.time - a.time)

// The reading closest to 24 hours before the latest one, if there is one
// within 45 minutes (readings are hourly).
export const findYesterday = (readings) => {
  const target = readings[0].time - 24 * HOUR
  const distance = (reading) => Math.abs(reading.time - target)
  const closest = readings.reduce((best, reading) =>
    distance(reading) < distance(best) ? reading : best
  )
  return distance(closest) <= 0.75 * HOUR ? closest : null
}

// Thin at the coolest point of the last 48 hours, heavy at the hottest.
export const digitWeight = (readings) => {
  const [latest] = readings
  const recent = readings
    .filter(({ time }) => time >= latest.time - 48 * HOUR)
    .map(({ feelsLike }) => feelsLike)
  const min = Math.min(...recent)
  const max = Math.max(...recent)
  const ratio = max === min ? 0.5 : (latest.feelsLike - min) / (max - min)
  return Math.round(MIN_WEIGHT + ratio * (MAX_WEIGHT - MIN_WEIGHT))
}

export const formatDegrees = (value) => {
  const rounded = Math.round(value)
  return `${rounded < 0 ? "\u2212" : ""}${Math.abs(rounded)}°`
}

export const caption = (readings, now) => {
  const [latest] = readings
  if (now - latest.time > 2 * HOUR) {
    const sameDay = now - latest.time < 24 * HOUR
    const when = new Date(latest.time).toLocaleString("en-US", {
      timeZone: TIME_ZONE,
      hour: "numeric",
      ...(sameDay ? {} : { month: "short", day: "numeric" }),
    })
    return `Reading from ${when}`
  }

  const yesterday = findYesterday(readings)
  if (!yesterday) return ""
  const change = Math.round(latest.feelsLike - yesterday.feelsLike)
  if (change === 0) return "Same as this time yesterday"
  return `${Math.abs(change)}° ${change > 0 ? "warmer" : "cooler"} than this time yesterday`
}

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { fetchReadings, loadCached, saveCached } from './readings'
import { caption, digitWeight, formatDegrees } from './utils'

const REFRESH_MS = 10 * 60 * 1000
const DIGITS_FONT = '100px "Inter Digits"'

function App() {
  const [readings, setReadings] = useState(loadCached)
  const [now, setNow] = useState(() => Date.now())
  const [failed, setFailed] = useState(false)
  const [fontReady, setFontReady] = useState(false)
  const stageRef = useRef(null)
  const digitsRef = useRef(null)

  useEffect(() => {
    let active = true

    const refresh = async () => {
      let latest = []
      try {
        latest = await fetchReadings()
      } catch (err) {
        console.error('Error fetching readings:', err)
      }
      if (!active) return
      setNow(Date.now())
      setFailed(latest.length === 0)
      if (latest.length) {
        setReadings(latest)
        saveCached(latest)
      }
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refresh()
    }

    refresh()
    const intervalId = setInterval(handleVisibility, REFRESH_MS)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      active = false
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  useEffect(() => {
    // Measure only once the real font is in, or the digits would jump.
    document.fonts
      .load(DIGITS_FONT, '0')
      .catch(() => {})
      .finally(() => setFontReady(true))
  }, [])

  const hasReading = readings.length > 0
  const text = hasReading ? formatDegrees(readings[0].feelsLike) : ''
  const weight = hasReading ? digitWeight(readings) : undefined

  const fitDigits = useCallback(() => {
    const stage = stageRef.current
    const digits = digitsRef.current
    if (!stage || !digits) return

    digits.style.fontSize = '100px'
    const { width, height } = digits.getBoundingClientRect()
    if (!width || !height) return
    const scale = Math.min(
      (stage.clientWidth * 0.9) / width,
      (stage.clientHeight * 0.55) / height
    )
    digits.style.fontSize = `${100 * scale}px`
  }, [])

  useLayoutEffect(() => {
    fitDigits()
    window.addEventListener('resize', fitDigits)
    return () => window.removeEventListener('resize', fitDigits)
  }, [text, weight, fontReady, fitDigits])

  useEffect(() => {
    if (text) document.title = `Feels like ${text}`
  }, [text])

  if (!hasReading) {
    return (
      <main className="stage">{failed && <p className="caption">No reading</p>}</main>
    )
  }

  return (
    <main className="stage" ref={stageRef}>
      <h1
        className={fontReady ? 'digits ready' : 'digits'}
        ref={digitsRef}
        style={{ fontWeight: weight }}
        aria-label={`Feels like ${text}`}
      >
        {text}
      </h1>
      <p className="caption">{caption(readings, now)}</p>
    </main>
  )
}

export default App

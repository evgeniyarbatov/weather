# Design

You should know how hot it is before you have read anything.

The page is a sibling of [time](https://evgeniyarbatov.github.io/time/): one thing, very large, with empty space around it.

## Rules

1. **One number.** Adding a second means both need labels, and the calm goes.
2. **No scrolling**, on any screen, in any orientation.
3. **Weight is the only signal.** Colour, icons and charts stay out.
4. **One quiet line below**, only when it has something to say.
5. **Never show a wrong or old number as if it were current.**

## Decisions

| Decision | Why |
|---|---|
| Show "feels like", not the actual temperature | In Saigon humidity can add 5° or more. This is the number you dress and run by |
| Whole degrees | `37.05°` is precision nobody uses |
| Digits run from thin (200) to very bold (900) | Heat reads as heaviness, at a glance. 6am and 2pm look different |
| Weight is relative to the last 48 hours | An absolute scale would barely move in Saigon, where it is always warm. The table also only keeps 2 days |
| Compare with the same time yesterday | A bare number means little; "2° warmer" means something. The same hour avoids comparing noon with midnight |
| Hide the comparison if no reading is within 45 minutes of that time | Readings are hourly, so a bigger gap means one is missing |
| Show the reading's time once it is over 2 hours old | One late reading is normal, two means collection has stopped |
| Always white, even in dark mode | Chosen for this page. The time page does follow dark mode |
| Text is `#111111`, the line below is `#767676` | Softer than pure black. The grey is the lightest that keeps 4.5:1 contrast on white |
| Our own copy of Inter, digits only | Weight has to change smoothly and look the same everywhere. 4 kB |
| Show the last saved reading first, then update | Opening the page should feel instant |
| Blank while loading, no spinner | A spinner would be the busiest thing on the page |
| Refresh every 10 minutes and on return to the tab | It can be left open like a clock |

## Left out on purpose

- **Humidity, wind and clouds.** Still collected in DynamoDB, not shown. "Feels like" already includes humidity and wind.
- **The history tables.** This page answers "what is it like now", not "what was it like".
- **A visible "feels like" label.** It is in the tab title and read out by screen readers.

## Sizes

- Digits take 90% of the width or 55% of the height, whichever is reached first. In practice that is width on a phone and height on a desktop.
- `App.jsx` measures the real text at 100px and scales it, because width changes with both the digits and their weight.
- The line below sits 8% up from the bottom edge.

## Changing it

- **Weight range:** `MIN_WEIGHT` and `MAX_WEIGHT` in `site/src/utils.js`. Check the thinnest on a small phone.
- **Wording of the line:** `caption()` in `site/src/utils.js`. Keep it on one line at 320px wide.
- **Digit size:** the two factors in `fitDigits()` in `site/src/App.jsx`. The layout tests check the same numbers.
- **City:** the coordinates in `terraform/variables.tf`, the time zone in `site/src/utils.js` and in the Lambda, and the description in `site/index.html`.
- **Characters in the big text:** rebuild the font from `inter-latin-wght-normal.woff2` in the npm package `@fontsource-variable/inter`, adding code points to the list:

  ```
  uvx --from 'fonttools[woff]' pyftsubset inter-latin-wght-normal.woff2 \
    --unicodes="U+0030-0039,U+00B0,U+2212" --layout-features=kern \
    --flavor=woff2 --output-file=site/src/fonts/inter-digits.woff2
  ```

Before merging, ask: can you tell hot from cool with your eyes half closed? If a change makes that harder, leave it out.

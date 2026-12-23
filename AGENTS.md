# Weather

One number: what the temperature feels like in Saigon right now. https://evgeniyarbatov.github.io/weather/

A Lambda function polls OpenWeatherMap hourly for one lat/lon and writes a flattened reading to DynamoDB (EventBridge schedule). A static React (Vite) site, hosted on GitHub Pages, reads that table directly from the browser through a Cognito identity pool. Terraform provisions the AWS side.

## Before changing how the page looks

Read [docs/DESIGN.md](docs/DESIGN.md). It holds the rules, the reason for each decision, and what was deliberately left out. The short version:

- One number, one small grey line, plain white, no scrolling at any size.
- Digit weight carries the heat. Don't add colour, icons, labels or charts to do that job.
- If a change reverses a decision there, update the document in the same commit.

## Layout

- `site/src/App.jsx`: the page. Loads readings, fits the digits to the screen.
- `site/src/utils.js`: pure logic (weight, comparison with yesterday, caption). No browser or AWS code here.
- `site/src/readings.js`: DynamoDB access and the saved copy in `localStorage`.
- `site/src/fonts/`: Inter, cut down to `0-9`, `°` and `−`.
- `site/tests/`: `utils` (unit), `layout` (every screen size), `behaviour` (loading, saving, refreshing).
- `terraform/`: DynamoDB table, Lambda, schedule, Cognito. Items expire after 2 days.
- `.github/workflows/`: `test.yml` on pull requests, `deploy.yml` on push to `main`.

## Commands

```
make env            # write site/.env from Terraform outputs
make run            # dev server
make test           # lint and unit tests
make test-browser   # Playwright tests on the production build
make build          # build into site/dist
```

## Testing

- Run `make test` and `make test-browser` before opening a pull request.
- `utils.js` must stay at 100% coverage; `make test` fails below that.
- New logic goes in `utils.js` with a unit test. New states or screen sizes go in the browser tests.
- Browser tests fake Cognito and DynamoDB (`tests/helpers.js`). They never touch AWS.
- After a visual change, look at `site/test-results/screenshots/`. Passing tests do not mean it looks right.
- For a visual change, refresh `docs/screenshots/` from there and put the images in the pull request.

## Gotchas

- Pushing to `main` deploys, and runs `terraform apply`. Don't run apply locally: it needs the `OWM_API_KEY` secret, which only CI has.
- The CI role (`github-weather`) is defined in the `impact-tracker` repo. Widen its policy there when adding new AWS resource types.
- Run `make env` after infra changes that alter the region, table name or identity pool.
- The digits font has no letters. Showing any other character in the big text means rebuilding the font (see the design doc).
- Tree-shaking is off in `vite.config.js` because Rollup takes minutes on this bundle with it on.
- The site is served under `/weather/` (Vite `base`).

## Before you finish a change

- Search for functions, files, settings and dependencies the change left unused, and delete them. Don't comment code out.
- In the same commit, correct whatever the change made wrong in `README.md`, `docs/` and this file. Fix stale lines you come across.
- If the project's purpose or audience changed, rewrite the opening of `README.md` and this file, and propose a new GitHub description.
- Run the tests. The `upkeep` workflow also fails on broken doc links, documented `make` targets that don't exist, and unused Python code.

# Weather

What the temperature feels like in Saigon right now, as one big number. The hotter it is, the heavier the digits.

Live at https://evgeniyarbatov.github.io/weather/

![A huge, heavy 39° on a white page](docs/screenshots/desktop-hot.png)

## How it works

A scheduled Lambda function fetches current weather from OpenWeatherMap and stores it in DynamoDB. A static site, hosted on GitHub Pages, reads the table directly from the browser via a Cognito identity pool and displays it.

## Deployment

Every push to `main` runs the site tests, `terraform apply`, then builds and publishes the site to GitHub Pages. The workflow needs:

- `OWM_API_KEY` repo secret — OpenWeatherMap API key.
- `AWS_ROLE_ARN` repo variable — IAM role GitHub Actions assumes via OIDC.

## Development

```
make env     # write site/.env from Terraform outputs
make run     # start the dev server
make test    # lint and unit tests
make test-browser    # Playwright tests on the production build
```

Data flow: [docs/architecture.md](docs/architecture.md). See [docs/DESIGN.md](docs/DESIGN.md) for the design and the reasons behind it.

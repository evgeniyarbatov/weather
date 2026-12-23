# Architecture

```
EventBridge (hourly) ─► Lambda ─► OpenWeatherMap
                          │
                          ▼
                       DynamoDB ◄── browser, through a Cognito identity pool ◄── static site on GitHub Pages
```

- **Collect:** the Lambda in `terraform/lambda/` fetches the weather for one location, flattens it and stores one item per reading. Items expire after 2 days.
- **Show:** the React site in `site/` reads the table straight from the browser and keeps the last reading in `localStorage`, so the page opens with a number.
- **Provision and deploy:** everything on AWS is in `terraform/`. A push to `main` tests, applies Terraform and publishes the site.

There is no API server: the identity pool gives visitors temporary credentials to read the table.

What the page shows, and why, is in [DESIGN.md](DESIGN.md).

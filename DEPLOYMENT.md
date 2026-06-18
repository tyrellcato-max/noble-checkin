# Noble Shields Portal Deployment

This app runs as a Node.js web service.

## Production Settings

Use these settings on the hosting provider:

- Start command: `npm start`
- Health check path: `/health`
- Port: use the provider's `PORT` environment variable, or `4173`
- Persistent data directory: set `DATA_DIR` to a mounted persistent disk path

The app stores employee profiles, properties, reports, schedules, timecards, visitors, mail, policies, and schedule templates in `state.json`.

## Recommended Hosting Shape

Use a Node.js web service or Docker web service with persistent disk/storage.

Required environment variables:

```text
NODE_ENV=production
DATA_DIR=/path/to/persistent/data
```

If using Docker, expose port `4173` unless the provider injects a `PORT` value.

## Domain Setup

After the web service is deployed, the hosting provider will give you either:

- a DNS `CNAME` target, or
- an `A` record IP address.

In your domain DNS settings:

```text
Type: CNAME
Name: app
Value: the-hosting-provider-target
```

That gives you:

```text
https://app.yourdomain.com
```

For the root domain, follow the hosting provider's DNS instructions. Many hosts use an `A` record or ALIAS/ANAME record for the root.

## First Login

Supervisor:

```text
Employee ID: NS-1043
Password: demo
```

Then go to `Employees` to add staff and assign one or multiple properties.

## Important Production Notes

- Replace the shared demo password with real authentication before using this for sensitive operations.
- Keep persistent storage enabled before employees start entering real reports or timecards.
- For permanent background GPS on locked phones, add a native background-location service to the mobile app.

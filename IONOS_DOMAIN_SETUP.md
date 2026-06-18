# IONOS Domain Setup for noblecheckin.info

Domain:

```text
noblecheckin.info
```

Recommended public app URL:

```text
https://app.noblecheckin.info
```

## Step 1: Deploy the App

Deploy this project to a Node.js host that supports persistent storage.

Recommended host:

```text
Render
```

This project includes `render.yaml`, so Render can create:

- a Node web service
- a persistent disk mounted at `/var/data`
- `DATA_DIR=/var/data`
- health check at `/health`

After deployment, Render will show a service URL such as:

```text
https://noble-checkin.onrender.com
```

Add `app.noblecheckin.info` as a custom domain in the hosting provider first. The provider will then show the DNS target to enter in IONOS.

## Step 2: Add DNS in IONOS

Log into IONOS:

```text
https://my.ionos.com
```

Open:

```text
Domains & SSL > noblecheckin.info > DNS
```

Add the DNS record given by the host.

Most hosts will use this shape:

```text
Type: CNAME
Host/Name: app
Value/Points to: the-hosting-provider-target
TTL: default
```

Example shape only:

```text
Type: CNAME
Host/Name: app
Value/Points to: noble-checkin.onrender.com
```

Use the exact value shown by the hosting provider, because it may be different from the example.

## Step 3: SSL

After DNS is saved, go back to the hosting provider and click verify/check DNS.

The host should issue SSL automatically. When it is ready, employees can use:

```text
https://app.noblecheckin.info
```

## First Admin Login

```text
Employee ID: NS-1043
Password: demo
```

Then go to:

```text
Employees
```

From there you can add employees, edit profiles, and assign one or multiple properties.

## Important

Do not start using this for live payroll, incident reports, or GPS records until persistent storage is enabled on the host.

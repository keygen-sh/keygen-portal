<a href="https://keygen.sh?ref=keygen-portal">
  <div>
    <img src="https://keygen.sh/images/logo-pill.png" width="200" alt="Keygen">
  </div>
</a>
<br>

[![Portal CI](https://github.com/keygen-sh/keygen-portal/actions/workflows/test.yml/badge.svg)](https://github.com/keygen-sh/keygen-portal/actions)
[![Discord Community](https://img.shields.io/badge/discord-community-blue)][discord]
[![License](https://img.shields.io/badge/license-apache%202.0-informational)][alv2]

# Keygen Portal

Keygen Portal is the official modern, open source dashboard for admins and
end-users to manage licensing via [Keygen][keygen], the fair source software
licensing and distribution API. Use Portal to sign into your Keygen account and
manage everything the API has to offer, from issuing licenses to publishing
releases.

## Managing Keygen with Portal

Portal covers nearly everything you can do with Keygen's API. The following
features are available in Portal:

- **Licensing**: manage products, policies, licenses, machines, components,
  processes, entitlements, groups, and users, including actions like renew,
  suspend, check-in, check-out, reset usage, ban, change owner, and more.
- **Distribution**: manage packages, releases, and artifacts, from uploading an
  artifact, to publishing a release, to yanking one. Platforms, architectures,
  channels, and engines are read-only.
- **Access and security**: manage API tokens, developer settings, public keys,
  and webhook endpoints and events.
- **Analytics**: keep an eye on a Keygen account with a metrics dashboard,
  complete with gauges and a license expiration heatmap.
- **Account**: manage general settings, passwords, 2FA, and team members.
- **And more**: a global command palette with search, onboarding for new
  accounts, and password recovery.

In addition, the following features are available in Portal for Keygen
Enterprise Edition (EE):

- **Environments**: manage and switch between separate environments within a
  Keygen account.
- **Permissions**: manage enterprise-grade roles and permissions for users,
  licenses, products, and tokens.
- **Event logs**: browse the audit trail of every single event that happens on
  a Keygen account.
- **Request logs**: browse the historical record of API requests.
- **Analytics**: activity charts, event charts, and leaderboards.
- **SSO/SAML**: sign into Portal via SSO.

Portal is built with React, TypeScript, Vite, TanStack Router/Query/Table,
Tailwind, Zod, Shadcn, Motion, and Recharts.

## Managed hosting with Keygen Cloud

The easiest way to get started with Portal is with [Keygen
Cloud][keygen-cloud]. We host Portal for you, right alongside Keygen, so
there's nothing for you to build, deploy, or upgrade.

## Self hosting Portal

Portal is a frontend that is separate from Keygen's API, so it works just as
well with a self-hosted instance of Keygen CE or Keygen EE as it does with Keygen Cloud.

Interested in self-hosting Keygen as well? Take a look at our [API self-hosting
docs][self-hosting].

### Requirements

The only thing you need to self-host Portal is a static web server, and an
instance of Keygen for Portal to talk to. Portal does not include or start
Keygen, so you'll need an instance up and running first.

Keygen must be accessible to your users over TLS, with a certificate that their
browsers trust. Portal must be served from the root of its own domain or
subdomain, e.g. `portal.example.com`. Serving Portal from a subpath, e.g.
`example.com/portal`, will fail.

Building Portal requires Node >= 22 and pnpm >= 10.

### Configure Portal

Portal is configured through environment variables, which are inlined at build
time. Changing a variable will require rebuilding Portal.

To clone Portal and create an environment file, run:

```bash
git clone https://github.com/keygen-sh/keygen-portal && cd keygen-portal
cp .env.sample .env.production
```

Next, configure `.env.production` to match your instance of Keygen:

```bash
# The host that the Keygen API is accessible at. Must match KEYGEN_HOST.
VITE_KEYGEN_HOST=licensing.example.com

# The API version that Portal targets.
VITE_KEYGEN_VERSION=1.8

# The account ID used for setting the tenant of Portal.
# Must match KEYGEN_ACCOUNT_ID.
VITE_KEYGEN_ACCOUNT_ID=<account>

# The edition of Keygen to target. Must match KEYGEN_EDITION.
VITE_KEYGEN_EDITION=CE

# The mode of Keygen. Must match KEYGEN_MODE.
VITE_KEYGEN_MODE=singleplayer
```

Portal always communicates to Keygen over TLS, so `VITE_KEYGEN_HOST` must be a
hostname, without a scheme or path. Your account ID was printed by Keygen's
`setup` command. The [API version][versioning] is not the same as the version
of the `keygen/api` image. For all available variables, see
[configuration](#configuration).

If you're not sure how your instance of Keygen is configured, Keygen reports
its edition, mode, and API version in the headers of every response:

```bash
curl -si https://licensing.example.com/v1/ping | grep -i '^keygen-'
```

If you're unable to ping Keygen, or `curl` rejects its certificate, your users'
browsers will too. When using Docker Compose, Keygen will use a self-signed
certificate unless `CADDY_ACME_EMAIL` is set, which browsers will reject unless
they trust Caddy's root certificate.

> [!WARNING]
> **Every `VITE_` variable is public.** Any environment variable prefixed with
> `VITE_` at build time is embedded into Portal's JavaScript bundle, whether
> Portal uses it or not. Never store your secrets this way.

### Build Portal

To install dependencies, run:

```bash
pnpm install --frozen-lockfile
```

To build Portal, run:

```bash
pnpm build
```

This will build Portal into the `dist` directory.

A missing or misconfigured variable will not fail the build. Instead, Portal
will fail to load in the browser, with a blank page and an error in the
console, e.g. `Missing required environment variables`. We recommend loading
Portal once after every deploy.

### Serve Portal

Portal can be served by any static web server. Your web server must do the
following:

- **Fallback**: serve `index.html` for any path that isn't a file, so that deep
  links and page refreshes work.
- **Caching**: never cache `index.html` or `version.json`. Everything under
  `/assets/` is content-hashed, and can be cached forever.
- **Missing assets**: respond with a `404 Not Found` for missing files under
  `/assets/`, instead of the fallback.
- **Security headers**: send a Content Security Policy that allows Portal to
  communicate with Keygen. See [security headers](#security-headers).

The examples below do all of the above, serving Portal at `portal.example.com`
for an instance of Keygen at `licensing.example.com`.

#### Caddy

To serve Portal with [Caddy](https://caddyserver.com), use the following
`Caddyfile`:

```caddyfile
portal.example.com {
	root * /srv/keygen-portal
	encode zstd gzip

	header {
		Content-Security-Policy "default-src 'self'; connect-src 'self' https://licensing.example.com; script-src 'self'; style-src 'self' https://assets.keygen.sh 'unsafe-inline'; font-src 'self' https://assets.keygen.sh; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none';"
		Referrer-Policy "no-referrer"
		X-Frame-Options "DENY"
		X-Content-Type-Options "nosniff"
	}

	handle /assets/* {
		@exists file
		header @exists Cache-Control "public, max-age=31536000, immutable"
		file_server
	}

	handle {
		header Cache-Control "no-cache"
		try_files {path} /index.html
		file_server
	}
}
```

Caddy will automatically provision a TLS certificate for `portal.example.com`.

#### Nginx

To serve Portal with [Nginx](https://nginx.org), use the following
configuration:

```nginx
map $uri $portal_cache_control {
    default     "no-cache";
    ~^/assets/  "public, max-age=31536000, immutable";
}

server {
    listen 80;
    server_name portal.example.com;

    root /var/www/keygen-portal;

    add_header Cache-Control $portal_cache_control;
    add_header Content-Security-Policy "default-src 'self'; connect-src 'self' https://licensing.example.com; script-src 'self'; style-src 'self' https://assets.keygen.sh 'unsafe-inline'; font-src 'self' https://assets.keygen.sh; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none';" always;
    add_header Referrer-Policy "no-referrer" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;

    location /assets/ {
        try_files $uri =404;
    }

    location / {
        try_files $uri /index.html;
    }
}
```

This configuration listens over plain HTTP, so you'll need to terminate TLS in
front of it, or add `listen 443 ssl` and a certificate. You'll need to keep each `add_header`
at the `server` level, since Nginx stops inheriting them in any `location` that
declares its own.

#### Docker

Portal does not ship with a `Dockerfile`, but you can build an image using the
Nginx configuration above. Save it as `nginx.conf`, alongside the following
`Dockerfile`:

```dockerfile
FROM node:22 AS build
WORKDIR /app
RUN npm install -g pnpm@10
COPY . .
RUN pnpm install --frozen-lockfile

ARG VITE_KEYGEN_HOST
ARG VITE_KEYGEN_VERSION=1.8
ARG VITE_KEYGEN_ACCOUNT_ID
ARG VITE_KEYGEN_EDITION=CE
ARG VITE_KEYGEN_MODE=singleplayer
RUN pnpm build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /var/www/keygen-portal
```

To keep local dependencies and environment files out of the image, run:

```bash
printf 'node_modules\ndist\n.env*\n' > .dockerignore
```

To build the image, run:

```bash
docker build -t keygen-portal \
  --build-arg VITE_KEYGEN_HOST="licensing.example.com" \
  --build-arg VITE_KEYGEN_ACCOUNT_ID="<account>" \
  .
```

To start Portal, run:

```bash
docker run --name portal -p 127.0.0.1:8080:80 keygen-portal
```

Since configuration is inlined at build time, it cannot be changed with
`docker run -e`. You'll need to build an image for each instance of Keygen, and
add an `ARG` for each additional variable you use.

#### Cloudflare Workers

Portal is set up for [Cloudflare
Workers](https://developers.cloudflare.com/workers/static-assets/)
out-of-the-box, via `wrangler.jsonc`.

Cloudflare applies the headers in `public/_headers` to every response, and by
default, these only allow Portal to talk to Keygen Cloud. Before deploying, add
your instance of Keygen to `connect-src` in `public/_headers`, e.g.
`https://licensing.example.com`. Without this, every request to Keygen will
fail.

To deploy Portal, run:

```bash
pnpm run deploy
```

This will build Portal and deploy it to a Worker named `keygen-portal`. To
serve Portal from your own domain, add a [custom
domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
to `wrangler.jsonc`. Make sure to use `pnpm run deploy`, since `pnpm deploy` is
a built-in pnpm command.

To preview a deploy locally, run:

```bash
pnpm preview
```

### Sign in

After deploying, open Portal and sign in with the admin email and password you
chose while setting up Keygen. Portal requires a password of at least 8
characters to sign in. New accounts will land on a quickstart, which walks
through creating your first product, policy, and license.

If you're unable to sign in, check your browser's console:

- If Portal is a blank page, a required environment variable was missing at
  build time.
- If requests are refused by the Content Security Policy, a host is missing
  from `connect-src`.
- If every request fails with a network or CORS error, your browser is unable
  to reach Keygen, or it does not trust Keygen's certificate.
- If Keygen responds with `account is invalid`, `VITE_KEYGEN_ACCOUNT_ID` does
  not match `KEYGEN_ACCOUNT_ID`.
- If refreshing a page responds with a `404 Not Found`, your web server is
  missing the fallback to `index.html`.
- If features are missing, or Keygen rejects them, `VITE_KEYGEN_EDITION` does
  not match `KEYGEN_EDITION`.

### Security headers

Portal ships with the security headers we use for Keygen Cloud in
`public/_headers`: a Content Security Policy, `Referrer-Policy`,
`X-Frame-Options`, and `X-Content-Type-Options`. Only Cloudflare reads this
file. On any other host, you'll need to set these headers yourself, like in the
Caddy and Nginx examples above.

The Content Security Policy in the examples above allows everything that a
self-hosted instance of Portal needs, without any integrations. If you use any
of the following, you'll need to extend it:

- **Artifact uploads**: add the host of your storage provider to `connect-src`.
- **`VITE_SENTRY_DSN`**: add the host of your DSN to `connect-src`.
- **`VITE_FATHOM_SITE_ID`**: add `https://*.usefathom.com` to `script-src`,
  `connect-src`, and `img-src`.
- **`VITE_LOGODEV_TOKEN`**: add `https://img.logo.dev` to `img-src`.

Portal uploads artifacts directly from the browser to your storage provider. In
addition to `connect-src`, your bucket will need a CORS rule allowing `PUT`
requests from Portal's origin. Without this, uploading artifacts will fail.

### Authentication

Portal supports two authentication schemes, configured via
`VITE_KEYGEN_AUTHENTICATION_SCHEME`:

- **Token**: Portal generates a token when you sign in, stores it in the
  browser, and sends it with each request. Tokens expire after 2 weeks. Token
  authentication works from any origin, without any CORS configuration. This is
  the default scheme.
- **Session**: Portal authenticates using cookies set by Keygen. Keygen will
  only set cookies for a single origin, which defaults to
  `https://portal.example.com` for an instance of Keygen at
  `licensing.example.com`. You can change this by setting `KEYGEN_PORTAL_HOST`
  for Keygen.

We recommend token authentication, unless you need SSO. Without session
authentication, signing in via SSO will fail.

If you're able to sign in but are immediately signed out when using session
authentication, Portal is not being served from the origin that Keygen sets
cookies for.

### Upgrading

Portal is updated regularly, but it's up to you to apply these updates on your
server.

To upgrade Portal, run:

```bash
git pull
pnpm install --frozen-lockfile
pnpm build
```

After deploying the new build, Portal will let signed in users know that a new
version is available. We recommend building once and deploying the same build
to every server, since builds without Git are given a new version each time.

Bug fixes and new features are released to Keygen Cloud more often than to
Keygen CE and Keygen EE, and Portal follows Keygen Cloud. A new version of
Portal may include features that your instance of Keygen does not support yet.

### Limitations

Portal is built for Keygen Cloud first, so there are a few limitations to be
aware of when self-hosting:

- **Emails**: password reset and invite emails are sent by Keygen, and will
  link to Keygen Cloud instead of your instance of Portal. To finish resetting
  a password, copy the token from the link and open
  `https://portal.example.com/<account>/auth/reset?token=<token>`.
- **Fonts**: Portal loads our typeface from `assets.keygen.sh`, which is not
  available to other origins. A self-hosted instance of Portal will fall back
  to a system font, and browsers will log a CORS error for each font. To
  silence these errors, remove the stylesheet from `index.html` before
  building.
- **Demo**: this repo includes a demo at `/demo`, which runs on mock data in
  the browser and does not communicate with Keygen. If you don't want to expose it, block
  `/demo` at your web server.

## Configuration

Portal is configured through environment variables, which are inlined at build
time. Portal can be configured with the following variables:

|                                     | Required | Default      | Description                                                                                                                                                                                                               |
| :---------------------------------- | :------- | :----------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `VITE_KEYGEN_HOST`                  | Yes      |              | The host that the Keygen API is accessible at, e.g. `api.keygen.sh`. Must be a hostname, without a scheme or path.                                                                                                        |
| `VITE_KEYGEN_VERSION`               | Yes      |              | The API version that Portal targets, e.g. `1.8`.                                                                                                                                                                          |
| `VITE_KEYGEN_MODE`                  | Yes      |              | The mode of Keygen: either `singleplayer` for single-tenant, or `multiplayer` for multi-tenant.                                                                                                                           |
| `VITE_KEYGEN_ACCOUNT_ID`            | Yes\*    |              | The account ID used for setting the tenant of Portal. When blank in multiplayer mode, Portal will prompt for an account when signing in, and will offer registration.<br><small>\* Required in singleplayer mode.</small> |
| `VITE_KEYGEN_EDITION`               | No       | `CE`         | The edition of Keygen to target: either `CE` for the Community Edition, or `EE` for the Enterprise Edition.                                                                                                               |
| `VITE_KEYGEN_AUTHENTICATION_SCHEME` | No       | `token`      | The client authentication scheme: either `token` for bearer tokens, or `session` for cookies.                                                                                                                             |
| `VITE_KEYGEN_DEFAULT_PLAN_ID`       | No\*     |              | The plan ID used when registering a new account.<br><small>\* Required for registration.</small>                                                                                                                          |
| `VITE_KEYGEN_SUPPORT_EMAIL`         | No       |              | The support contact shown in error and help UI, i.e. command palette, error pages, etc.                                                                                                                                   |
| `VITE_ALLOWED_HOSTS`                | No       |              | Additional hosts that the Vite dev server will accept. Must be a comma-delimited list of hostnames, e.g. `portal.keygen.dev,localhost`.                                                                                   |
| `VITE_LOGODEV_TOKEN`                | No       |              | The publishable token for [Logo.dev](https://logo.dev), used to show business logos in the sidebar.                                                                                                                       |
| `VITE_FATHOM_SITE_ID`               | No       |              | The site ID for [Fathom Analytics](https://usefathom.com), a privacy-friendly analytics provider.                                                                                                                         |
| `VITE_SENTRY_DSN`                   | No       |              | The DSN for [BetterStack](https://betterstack.com) error reporting via the Sentry SDK.                                                                                                                                    |
| `VITE_SENTRY_ENVIRONMENT`           | No       | `production` | The environment label used on each error report, e.g. `development`.                                                                                                                                                      |
| `SENTRY_AUTH_TOKEN`                 | No       |              | The auth token used for uploading source maps to BetterStack at build time. Without this, source maps will not be generated.                                                                                              |
| `SENTRY_ORG`                        | No       |              | The organization used for uploading source maps.                                                                                                                                                                          |
| `SENTRY_PROJECT`                    | No       |              | The project used for uploading source maps.                                                                                                                                                                               |
| `SENTRY_URL`                        | No       |              | The URL used for uploading source maps.                                                                                                                                                                                   |

Values are case-sensitive. The edition and mode of Portal must match the
edition and mode of your instance of Keygen. Billing is only available for
Keygen Cloud.

## Developing

### Environment

To create an environment file, run:

```bash
cp .env.sample .env
```

At a minimum, you'll need the following:

```bash
VITE_KEYGEN_ACCOUNT_ID=1d6c6f07-6caf-4274-933c-9a360f0d03a2
VITE_KEYGEN_EDITION=CE
VITE_KEYGEN_MODE=singleplayer
VITE_KEYGEN_HOST=api.keygen.localhost
VITE_KEYGEN_VERSION=1.8
```

Portal talks to Keygen over TLS, so your local instance of Keygen will need a
certificate that your browser trusts. For all available variables, see
[configuration](#configuration).

### Setup

To install dependencies, run:

```bash
pnpm install
```

### Running

To start the app, run:

```bash
pnpm run dev
```

The app will be available at `http://localhost:5173`. To use another hostname,
add it to `VITE_ALLOWED_HOSTS`.

### Testing

To run the test suite, run:

```bash
pnpm run test
```

To run the linter and check formatting, run:

```bash
pnpm lint:check
pnpm format:check
```

## License

Portal is licensed under the [Apache 2.0][alv2] license. "Keygen" and related
marks are trademarks of Keygen LLC, and therefore, these marks may not be used
in derivative forks intended for redistribution.

## Contributing

If you discover an issue, or are interested in a new feature, please open an
issue. If you want to contribute code, feel free to open a pull request. If the
PR is substantial, it may be beneficial to open an issue beforehand to discuss.

The CLA is available [here][cla].

## Security

We take security at Keygen very seriously. We try to perform annual pen-tests
on our code bases and infrastructure. In addition, we regularly perform both
internal and external code audits.

If you believe you've found a vulnerability, please see our [`SECURITY.md`](https://github.com/keygen-sh/keygen-portal/blob/master/SECURITY.md)
file.

## Is it any good?

[Yes.](https://news.ycombinator.com/item?id=3067434)

[keygen]: https://keygen.sh
[keygen-cloud]: https://keygen.sh
[self-hosting]: https://keygen.sh/docs/self-hosting/
[versioning]: https://keygen.sh/docs/api/versioning/
[support]: mailto:support@keygen.sh
[discord]: https://discord.gg/TRrhSaWSsN
[sales]: mailto:sales@keygen.sh
[alv2]: https://github.com/keygen-sh/keygen-portal/blob/master/LICENSE.md
[cla]: https://keygen.sh/cla/

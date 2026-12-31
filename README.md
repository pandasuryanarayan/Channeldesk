# ChannelDesk — web

The ChannelDesk frontend: plain HTML, CSS and JS. No build step, no secrets.
Deployed as a static site on **Zoho Catalyst Slate** (or GitHub Pages).

## Files

| File | What it is |
|---|---|
| `index.html` | Overview — KPIs, weekly views, upcoming, recent uploads |
| `uploads.html` | The upload log with platform / status filters |
| `calendar.html` | Month grid + next 7 days |
| `channels.html` · `channel.html?id=` | Channel list and one channel's detail |
| `analytics.html` | KPIs, weekly views, uploads by channel, top videos |
| `connect.html` | Connect YouTube / Facebook Page / Instagram |
| `log-upload.html` | Log an upload by hand |
| `login.html` | Sign in with Google |
| `app.js` · `app.css` | Shared shell, page renderers and the whole stylesheet |
| `config.js` | **The one file to edit**: `apiBase` = your backend URL |
| `version.json` | Build id — drives the "new deploy → reload" check |
| `scripts/bump-build.js` | `npm run bump` — stamps a new build id before each deploy |

## Point it at the backend

Edit `config.js`:

```js
window.CD_CONFIG = { apiBase: 'https://<your-appsail-url>' };
```

Add this site's origin to the backend's `ALLOWED_ORIGINS`.

## Deploy

```bash
npm run bump        # new build id in version.json + every page + app.js
git add -A && git commit -m "deploy" && git push
```

Slate deploys from the repo root. No build command, output folder `/`.

## Cache

`app.js` fetches `version.json` (no-store) on load and when the tab becomes
visible; if the build id is newer it reloads once with `?v=<build>`. Asset URLs
carry the same id. The build in use is shown in the sidebar footer.

# What happens when I open our app's URL

Measured on **https://staging-zd.propone.pk/** — 25 Nov 2026, build `20261120_110112`, login page `/en/admin/login`.

## 1. The request never reaches us first — Cloudflare Access does
Every path on the host (except `/api/*`) answers **302 → `zameen-zt.cloudflareaccess.com/.../login`** until you sign in with Google Workspace. Response carries `www-authenticate: Cloudflare-Access` and `cache-control: no-store`. After SSO, Cloudflare sets an HttpOnly session cookie on the app domain and sends you back to the path you asked for. `/` itself then redirects again to the localized route.

## 2. The HTML document: tiny and empty
| | |
|---|---|
| Served by | Cloudflare → pod `propone-react-…` (`x-server` header), `cf-cache-status: DYNAMIC` |
| Protocol / encoding | HTTP/2, `zstd` |
| TTFB | ~180 ms |
| Size | **1.3 KB** — the same file for every route (`/` and `/en/admin/login` return identical HTML) |

It contains only `<head>` links and `<div id="root"></div>`. No form, no text.

## 3. What the HTML asks for (waterfall, in order)
| File | Host | Wire size | Blocks render? |
|---|---|---|---|
| Google Fonts CSS (Figtree 400/500/600) | fonts.googleapis.com | 0.2 KB | **Yes** |
| `main.2cfde232.css` | stage-react-assets.propone.pk | 17 KB (br) | **Yes** |
| `main.1514f28b.js` (`defer`) | stage-react-assets.propone.pk | **1.32 MB br / 4.26 MB raw** | No, but nothing shows until it runs |
| Figtree `.woff2` | fonts.gstatic.com | 20 KB | No (`display=swap`) |
| `locales/en/translation.json` | assets CDN (fetched by JS) | 28 KB | No |
| `login-illustration.png` | assets CDN (from CSS) | 49 KB | No |
| gtag.js, Google Sign-In client, Cloudflare RUM beacon | third parties | — | No |

Assets come from a separate CDN host (Cloudflare in front of CloudFront), served with `cache-control: max-age=604800` (7 days) under a per-deploy folder with hashed filenames.

## 4. Render-blocking files
`renderBlockingStatus = "blocking"` on exactly two: **the Google Fonts stylesheet** and **`main.css`**. The browser won't paint until both arrive. The fonts CSS is a cross-origin request to Google (one curl sample took 1.3 s TTFB), so it can delay first paint even though our own CSS is fast.

The real critical path, though, is the **JS bundle**: the page is blank until 1.32 MB downloads and 4.26 MB of JavaScript is parsed and executed, because React builds the whole UI.

## 5. Performance trace (warm cache, visible tab)
TTFB 182 ms → DOM interactive 194 ms → DOMContentLoaded 216 ms → load 282 ms → **First Contentful Paint 312 ms**. CLS 0. JS heap 21 MB.
On a cold cache the JS download dominates: at 10 Mbps, 1.32 MB alone is roughly 1 s before React can start. (Record in Chrome with *Disable cache* to see it.)

## 6. Cookies and storage (names only)
- **Cookies visible to JS:** `_ga`, `_ga_04468RKTPJ` (Google Analytics).
- **HttpOnly (Application → Cookies only):** Cloudflare Access session cookie(s) — JS can't read them.
- **localStorage:** `i18nextLng` (selected language). After sign-in, the app adds its own auth keys.
- **sessionStorage, IndexedDB, Cache Storage, Service Workers:** none.

## 7. Built on the server or in the browser?
**In the browser (client-side rendering).** View Page Source shows 1.3 KB with an empty `#root` and no `<input>`. The Elements panel shows ~170 KB of DOM: 61 elements inside `#root`, including the email and password inputs and "Welcome to Propone!". Disable JavaScript and the page is blank apart from `<noscript>`. (By contrast, the Cloudflare Access page in step 1 *is* server-rendered.)

## 8. Ideas
1. **Split the 4.26 MB bundle** (route-level `React.lazy`). The login page shouldn't ship the whole app.
2. **Self-host Figtree** or `preload` the font CSS to take a third-party origin off the render-blocking path.
3. Mark hashed assets `immutable` with a 1-year max-age. The deploy folder already busts the cache.
4. Load gtag and Google Sign-In only where they're needed.

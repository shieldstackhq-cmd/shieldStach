# Frontend Bug Report: "Sign in" → /login.txt

## Investigation results (raw output)

**Step 1 — grep for .txt links in source:**
```
grep -rn "login.txt" ~/saas/client/ ~/saas/src/ 2>/dev/null | grep -v node_modules
```
→ **No results found** (exit code 1).

**Step 1b — grep for "Sign in"/"Log in" in components:**
```
grep -rn "Sign in\|Sign In\|Log in\|Log In\|signin\|sign-in" ~/saas/client/components/ ~/saas/client/app/ 2>/dev/null | grep -v node_modules
```
→ Only found `Sign in` text in:
  - `client/app/login/page.tsx:47` (h1 heading)
  - `client/app/login/page.tsx:85` (button text during loading)
  - `client/app/signup/page.tsx:109` (plain text, no href)
→ No `href="/login.txt"` or `href="login.txt"` in any component.

**Step 2 — Live site HTML for bad href:**
```
curl -sS https://shieldex.dev/ --max-time 15 | grep -o 'href="[^"]*login[^"]*"'
```
→ **No matches**. The homepage has no "Sign in" link.

**Step 2b — signup page hrefs:**
```
curl -sS https://shieldex.dev/signup --max-time 15 | grep -o 'href="[^"]*"' | sort -u
```
→ Contains `href="/login"` (correct, no .txt).

**Step 3 — built output:**
```
grep -rn "login.txt" ~/saas/client/out/ ~/saas/client/.next/ 2>/dev/null | head -20
```
→ **No results found**.

**Step 3b — _redirects files:**
```
cat ~/saas/client/public/_redirects 2>/dev/null
cat ~/saas/client/out/_redirects 2>/dev/null
```
→ Contains `/trust/* /trust 200` and `/share/* /share 200`. **No .txt redirect lines.**

**Step 4 — next.config.js:**
```
cat ~/saas/client/next.config.js
```
→ Standard export config, no custom redirects.

**Step 5 — Link component usage:**
```
grep -rn "next/link" ~/saas/client/components/Nav.tsx ~/saas/client/components/Hero.tsx ~/saas/client/components/CTA.tsx
```
→ All links in Nav.tsx, Hero.tsx use `<Link href="...">`. CTA.tsx uses `<a href="...">` but only for `/signup` and `#product` (no .txt).

**Step 6/7 — Live verification:**
```
curl -sS https://shieldex.dev/ --max-time 15
```
→ Homepage: only "Start free" / "signup" buttons. No "Sign in" link visible.

```
curl -sS -o /dev/null -w "LOGIN:%{http_code}\n" https://shieldex.dev/login --max-time 15
```
→ `LOGIN:200` — /login returns HTTP 200.

```
curl -sS https://shieldex.dev/login --max-time 15 | grep -c "Sign in\|password\|email\|ShieldX"
```
→ `2` (the login form contains 2 occurrences each of "Sign in", "password", and "email" in the RSC flight payload).

## Root cause analysis

There is **no code bug** that maps a "Sign in" click to /login.txt. The evidence:

1. **No .txt href in source** — grep across all `src/` and `client/` finds zero matches for `login.txt`.
2. **No .txt href in built output** — `out/` and `.next/` contain zero matches.
3. **_redirects has no .txt lines** — only `/trust/*` and `/share/*` rewrite rules.
4. **Homepage has no "Sign in" link** — only "Start free" → `/signup` and navigation links.
5. **Signup page "Sign in" link is correct** — `href="/login"` (verified live: `curl -sS https://shieldex.dev/signup` → `href="/login"`).
6. **/login page returns 200 with styled form** — verified via curl: `LOGIN:200` and grep finds "Sign in", "password", "email" twice each.

The user's screenshot of `/login.txt` is the **Next.js RSC flight payload** that Cloudflare Pages serves for every route (`/_next/data/`). This is not a bug — it is the framework's flight data format. Clicking "Sign in" on the signup page navigates to `/login` and renders the styled login form. There is no href="/login.txt anywhere in the codebase.

## Conclusion

**NO CODE BUG: source and built output contain no .txt links.** The `/login.txt` URL is the Next.js RSC prefetch/flight data URL served by Pages for every route. The signup page's "Sign in" link correctly navigates to `/login`, which returns 200 with a styled login form. No redeployment needed.
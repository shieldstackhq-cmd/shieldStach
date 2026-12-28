#!/usr/bin/env python3
import os, re, glob

ROOT = "client"
DOMAIN = "https://shieldstack-api.shieldstalk.workers.dev"

authfetch_files = {
    "client/app/dashboard/billing/page.tsx",
    "client/app/admin/tenants/page.tsx",
    "client/app/admin/support/page.tsx",
    "client/app/dashboard/components/TrustScoreCard.tsx",
    "client/app/admin/users/page.tsx",
    "client/app/admin/page.tsx",
    "client/lib/useSuperadmin.ts",
    "client/components/Nav.tsx",
    "client/components/dashboard/TrustScoreGauge.tsx",
    "client/app/dashboard/components/SchedulesCard.tsx",
    "client/app/dashboard/components/ReadinessVerdictCard.tsx",
    "client/app/dashboard/components/SettingsCard.tsx",
    "client/app/dashboard/components/QuestionnaireUpload.tsx",
    "client/app/dashboard/components/PlanFlexibilityCard.tsx",
    "client/app/dashboard/components/AiInventoryCard.tsx",
    "client/app/dashboard/api.ts",
    "client/app/dashboard/security/page.tsx",
    "client/app/dashboard/settings/page.tsx",
    "client/app/dashboard/vendors/page.tsx",
    "client/app/dashboard/trust/page.tsx",
    "client/app/dashboard/scans/page.tsx",
    "client/app/dashboard/questionnaire/page.tsx",
    "client/app/dashboard/questionnaire/inbox/page.tsx",
    "client/app/dashboard/scans/components/ReportsSection.tsx",
    "client/app/dashboard/components/BillingCard.tsx",
    "client/app/dashboard/components/TeamCard.tsx",
    "client/app/dashboard/components/ScanComments.tsx",
    "client/app/dashboard/components/DeflectionHeroCard.tsx",
    "client/app/dashboard/components/ApiKeysCard.tsx",
    "client/app/dashboard/components/Topbar.tsx",
    "client/components/dashboard/Topbar.tsx",
    "client/components/dashboard/VerificationBanner.tsx",
    "client/app/dashboard/page.tsx",
    "client/app/dashboard/compliance/page.tsx",
}

files = []
for pat in ["app/**/*.ts", "app/**/*.tsx", "components/**/*.ts", "components/**/*.tsx", "lib/**/*.ts", "lib/**/*.tsx"]:
    files += glob.glob(os.path.join(ROOT, pat), recursive=True)
files = sorted(set(f for f in files if "node_modules" not in f and not f.endswith("lib/auth-client.ts")))

changed = 0
for path in files:
    orig = open(path).read()
    s = orig
    is_af = path in authfetch_files
    used = set()

    # 1) API base const and inline process.env expressions
    s = re.sub(
        r'process\.env\.NEXT_PUBLIC_API_URL\s*\|\|\s*"' + re.escape(DOMAIN) + r'"',
        "apiBase()",
        s,
    )
    if "apiBase()" in s:
        used.add("apiBase")
    # collapse const API = apiBase(); duplicates? keep as is.

    if is_af:
        # 2) fetch -> authFetch (avoid existing authFetch)
        s = re.sub(r"(?<![\w.])fetch\(", "authFetch(", s)
        if "authFetch(" in s:
            used.add("authFetch")

        # 3) remove Authorization: Bearer headers (single-line patterns first)
        s = re.sub(r"\{\s*Authorization:\s*`Bearer \$\{[^}]+\}`\s*\}", "{}", s)
        s = re.sub(r",\s*Authorization:\s*`Bearer \$\{[^}]+\}`", "", s)
        s = re.sub(r"Authorization:\s*`Bearer \$\{[^}]+\}`,\s*", "", s)
        # multiline standalone Authorization lines
        s = re.sub(r"\n\s*Authorization:\s*`Bearer \$\{[^}]+\}`,?", "", s)

        # 4) token reads -> getToken()
        if re.search(r'localStorage\.getItem\(["\']token["\']\)', s):
            s = re.sub(
                r'typeof window !== "undefined"\s*\?\s*localStorage\.getItem\(["\']token["\']\)\s*:\s*null',
                "getToken()",
                s,
            )
            s = re.sub(r'localStorage\.getItem\(["\']token["\']\)', "getToken()", s)
            used.add("getToken")

    if s == orig:
        continue

    # 5) add import if missing
    needed = sorted(used)
    if needed:
        rel = os.path.relpath("client/lib/auth-client", os.path.dirname(path))
        if not rel.startswith("."):
            rel = "./" + rel
        # check existing import from auth-client
        m = re.search(r'import\s*\{([^}]*)\}\s*from\s*"([^"]*auth-client)"', s)
        if m:
            existing = [x.strip() for x in m.group(1).split(",") if x.strip()]
            merged = existing + [n for n in needed if n not in existing]
            s = s[:m.start()] + "import { " + ", ".join(merged) + ' } from "' + m.group(2) + '"' + s[m.end():]
        else:
            line = 'import { ' + ", ".join(needed) + ' } from "' + rel + '";\n'
            # insert after "use client" directive if present, else at top
            if s.startswith('"use client";'):
                idx = s.find("\n")
                s = s[:idx+1] + "\n" + line + s[idx+1:]
            elif s.startswith("'use client';"):
                idx = s.find("\n")
                s = s[:idx+1] + "\n" + line + s[idx+1:]
            else:
                s = line + s
    open(path, "w").write(s)
    changed += 1

print(f"files changed: {changed}")

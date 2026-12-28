import { Command } from "commander";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const program = new Command();

const A05_HEADERS_BLOCK = `async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'self'" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },`;

const A05_HEADER_LIST = [
  { key: "Content-Security-Policy", value: "default-src 'self'" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

type FixResult = { applied: boolean; file?: string; reason?: string };

// Applies an A05 missing-header fix ONLY. Never touches other categories.
function applyA05HeadersFix(repo: string): FixResult {
  const nextConfigPath = path.join(repo, "next.config.js");
  const vercelPath = path.join(repo, "vercel.json");

  if (existsSync(nextConfigPath)) {
    const text = readFileSync(nextConfigPath, "utf-8");
    if (text.includes("headers()") || text.includes("headers:")) {
      return { applied: false, file: "next.config.js", reason: "headers() already present" };
    }
    const match = text.match(/(const\s+nextConfig\s*=\s*\{|module\.exports\s*=\s*\{)/);
    if (!match || match.index === undefined) {
      return { applied: false, file: "next.config.js", reason: "could not find a config object to extend safely" };
    }
    const insertAt = match.index + match[0].length;
    const updated = `${text.slice(0, insertAt)}\n  ${A05_HEADERS_BLOCK}\n${text.slice(insertAt)}`;
    writeFileSync(nextConfigPath, updated);
    return { applied: true, file: "next.config.js" };
  }

  if (existsSync(vercelPath)) {
    try {
      const config = JSON.parse(readFileSync(vercelPath, "utf-8"));
      const headers = Array.isArray(config.headers) ? config.headers : [];
      const already = headers.some((h: any) => h && h.source === "/(.*)");
      if (already) {
        return { applied: false, file: "vercel.json", reason: "headers for /(.*) already present" };
      }
      config.headers = [...headers, { source: "/(.*)", headers: A05_HEADER_LIST }];
      writeFileSync(vercelPath, `${JSON.stringify(config, null, 2)}\n`);
      return { applied: true, file: "vercel.json" };
    } catch {
      return { applied: false, file: "vercel.json", reason: "vercel.json could not be parsed" };
    }
  }

  return { applied: false, reason: "no next.config.js or vercel.json found" };
}

// Opens a PR with the A05 fix using the local git checkout and GITHUB_TOKEN.
function openFixPr(repo: string, file: string, summary: string): { opened: boolean; branch?: string; detail?: string } {
  const githubToken = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_REPOSITORY_OWNER;
  const repoName = process.env.GITHUB_REPOSITORY_NAME;
  const base = process.env.GITHUB_BASE_REF || "main";

  if (!githubToken || !owner || !repoName) {
    return {
      opened: false,
      detail: "GITHUB_TOKEN, GITHUB_REPOSITORY_OWNER, and GITHUB_REPOSITORY_NAME are required to open a PR. The fix was written locally.",
    };
  }

  const branch = `shieldx/fix-a05-headers-${Date.now()}`;
  try {
    execFileSync("git", ["checkout", "-b", branch], { cwd: repo, stdio: "pipe" });
    execFileSync("git", ["add", file], { cwd: repo, stdio: "pipe" });
    execFileSync(
      "git",
      [
        "-c",
        "user.name=ShieldX Bot",
        "-c",
        "user.email=bot@shieldx.dev",
        "commit",
        "-m",
        "fix(a05): add security headers",
      ],
      { cwd: repo, stdio: "pipe" }
    );
    execFileSync("git", ["push", "origin", "HEAD"], { cwd: repo, stdio: "pipe" });
  } catch (e: any) {
    return { opened: false, branch, detail: `git push failed: ${String(e?.message || e)}` };
  }

  return { opened: true, branch, detail: `PR branch ${branch} pushed against ${base}. Open the PR at https://github.com/${owner}/${repoName}/compare/${base}...${branch}?expand=1 (${summary}).` };
}

program
  .name("shieldstack-cli")
  .description("ShieldX CLI — security scans and PR comments (automated checks, not a penetration test)")
  .version("1.0.0");

program
  .command("scan")
  .description("Run a security scan against a target")
  .option("--repo <path>", "Path to the repository", ".")
  .option("--token <jwt>", "JWT authentication token")
  .option("--api <url>", "ShieldX API URL", "http://localhost:8787")
  .option("--pr <number>", "GitHub PR number for comment")
  .option("--fix", "Open a PR with an A05 missing-header fix (headers() in next.config.js or vercel.json)")
  .action(async (options) => {
    const { repo, token, api, pr, fix } = options;

    // Read package.json for project name
    let projectName = "unknown";
    try {
      const pkgPath = path.join(repo, "package.json");
      const pkg = JSON.parse(readFileSync(pkgPath, "utf-8"));
      projectName = pkg.name || "unknown";
    } catch {
      // ignore
    }

    const targetUrl = process.env.SHIELD_X_TARGET || process.env.SHIELDSTACK_TARGET || process.env.SHIELDX_TARGET || "http://localhost:3000";

    // POST /api/scans
    const scanRes = await fetch(`${api}/api/scans`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ target_url: targetUrl }),
    });

    if (!scanRes.ok) {
      console.error("Failed to start scan:", await scanRes.text());
      process.exit(1);
    }

    const scanData = await scanRes.json();
    const scanId = scanData.id || scanData.scanId;
    console.log(`Scan created: ${scanId}`);

    // Poll GET /api/scans/:id until the scan is no longer pending
    let status = scanData.status || "pending";
    let findings: any[] = scanData.findings || [];
    const startTime = Date.now();
    while ((status === "pending" || status === "running") && Date.now() - startTime < 120000) {
      await new Promise((r) => setTimeout(r, 2000));
      const pollRes = await fetch(`${api}/api/scans/${scanId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (pollRes.ok) {
        const pollData = await pollRes.json();
        status = pollData.status;
        findings = pollData.findings || [];
      }
    }

    const count = (sev: string) =>
      findings.filter((f: any) => String(f.severity || "").toLowerCase() === sev).length;

    const critical = count("critical");
    const high = count("high");
    const medium = count("medium");
    const low = count("low");

    const shortId = String(scanId || "").substring(0, 8);
    const a05Findings = findings.filter((f: any) => String(f.owasp_category || "").toUpperCase() === "A05");
    const otherFindings = findings.filter((f: any) => String(f.owasp_category || "").toUpperCase() !== "A05");

    let fixResult: FixResult | null = null;
    let fixPr: { opened: boolean; branch?: string; detail?: string } | null = null;

    if (fix) {
      if (a05Findings.length === 0) {
        console.log("--fix: no A05 findings, nothing to auto-fix.");
      } else {
        fixResult = applyA05HeadersFix(repo);
        if (fixResult.applied && fixResult.file) {
          console.log(`--fix: wrote A05 header fix to ${fixResult.file}`);
          if (pr) {
            fixPr = openFixPr(repo, fixResult.file, `${a05Findings.length} A05 header findings`);
            console.log(fixPr.opened ? fixPr.detail : `--fix: PR not opened — ${fixPr.detail}`);
          }
        } else {
          console.log(`--fix: skipped — ${fixResult.reason}`);
        }
      }
    }

    const fixNote = fix
      ? "\n> This fix was generated for A05 header findings. Review before merging.\n"
      : "";

    const manualSuggestedFixLines = otherFindings.length
      ? `\n**Suggested fixes (apply manually — not auto-fixed):**\n${otherFindings
          .map((f: any) => `- \`${f.owasp_category}\` ${f.endpoint}: ${f.fix_suggestion} (Suggested fix — manual)`)
          .join("\n")}\n`
      : "";

    const fixStatusLine = fixResult?.applied
      ? `\n**A05 header fix:** written to \`${fixResult.file}\`${fixPr?.opened ? ` on branch \`${fixPr.branch}\`` : ""}.\n`
      : "";

    const comment = `## ShieldX Scan — ${shortId}
**Automated OWASP findings:** ${findings.length} (${critical} critical, ${high} high, ${medium} medium, ${low} low)
Scans are automated fetch-based checks and do not constitute a penetration test or a complete security assessment.
| Severity | Category | Endpoint | Suggested fix |
|---|---|---|---|
${findings.map((f: any) => `| ${f.severity} | ${f.owasp_category} | ${f.endpoint} | ${f.fix_suggestion} |`).join("\n")}
${fixNote}${fixStatusLine}${manualSuggestedFixLines}
**Questionnaire answers:** template answers are stored in the dashboard. They are starting points, not verified claims about your security posture.`;

    console.log(comment);

    // Post PR comment if --pr provided
    if (pr) {
      const githubToken = process.env.GITHUB_TOKEN;
      if (!githubToken) {
        console.error("GITHUB_TOKEN env var required for PR comments");
        process.exit(1);
      }
      // Extract owner/repo from git remote or env
      const owner = process.env.GITHUB_REPOSITORY_OWNER || "owner";
      const repoName = process.env.GITHUB_REPOSITORY_NAME || projectName;
      const commentRes = await fetch(
        `https://api.github.com/repos/${owner}/${repoName}/issues/${pr}/comments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${githubToken}`,
          },
          body: JSON.stringify({ body: comment }),
        }
      );
      if (commentRes.ok) {
        console.log("PR comment posted successfully");
      } else {
        console.error("Failed to post PR comment:", await commentRes.text());
      }
    }
  });

program.parse();

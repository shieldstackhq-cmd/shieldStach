"""OWASP Top 10 checks for ShieldX scanner."""

from ssrf_guard import is_safe_target

# Import individual checks at top
from checks.a01_access import check_a01_access_control
from checks.a02_crypto import check_a02_crypto
from checks.a03_injection import check_a03_injection
from checks.a04_insecure_design import a04_check
from checks.a05_misconfig import check_a05_misconfig
from checks.a06_components import check_a06_components
from checks.a07_auth import check_a07_auth
from checks.a08_integrity import a08_check
from checks.a09_logging import check_a09_logging
from checks.a10_ssrf import a10_check


async def run_check(check_func, url, timeout):
    """Run a single check with error handling."""
    try:
        return await check_func(url, timeout)
    except Exception:
        return None


def run_all_checks(target_url: str, max_requests: int = 20, timeout: int = 15) -> dict:
    """Run all 10 OWASP checks against target_url.

    Returns {"status": "complete"|"partial", "findings": [...]}.
    """
    if not is_safe_target(target_url):
        return {"status": "error", "findings": [], "error": "unsafe_target"}

    findings = []
    import time
    start_time = time.time()

    # A01: Broken Access Control
    result = check_a01_access_control(target_url, timeout)
    if result:
        findings.append(result)

    # A02: Cryptographic Failures
    result = check_a02_crypto(target_url, timeout)
    if result:
        findings.append(result)

    # A03: Injection
    result = check_a03_injection(target_url, timeout)
    if result:
        findings.append(result)

    # A04: Insecure Design
    result = a04_check(target_url)
    if result:
        findings.append(result)

    # A05: Security Misconfiguration
    result = check_a05_misconfig(target_url, timeout)
    if result:
        findings.append(result)

    # A06: Vulnerable and Outdated Components
    result = check_a06_components(target_url, timeout)
    if result:
        findings.append(result)

    # A07: Identification and Authentication Failures
    result = check_a07_auth(target_url, timeout)
    if result:
        findings.append(result)

    # A08: Software and Data Integrity Failures
    result = a08_check(target_url)
    if result:
        findings.append(result)

    # A09: Security Logging and Monitoring Failures
    result = check_a09_logging(target_url, timeout)
    if result:
        findings.append(result)

    # A10: Server-Side Request Forgery
    result = a10_check(target_url)
    if result:
        findings.append(result)

    elapsed = time.time() - start_time
    status = "complete" if elapsed < timeout else "partial"

    return {"status": status, "findings": findings}
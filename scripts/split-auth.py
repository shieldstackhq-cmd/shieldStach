#!/usr/bin/env python3
import os, re

src = open("src/routes/auth.ts").read().splitlines()
def block(a, b):
    return "\n".join(src[a - 1:b])

os.makedirs("src/routes/auth", exist_ok=True)

# --- Schemas ---
schema_ranges = [
    (17, 23), (24, 29), (30, 33), (34, 38), (39, 42), (43, 47), (48, 52),
    (53, 57), (58, 61), (62, 65), (548, 553), (599, 603), (1069, 1073),
]
schema_text = "\n\n".join(block(a, b).strip() for a, b in schema_ranges)
schema_text = re.sub(r"^const (\w+Schema) =", r"export const \1 =", schema_text, flags=re.M)

# --- Helpers (lines 73-259) ---
helper_text = block(73, 259)
helper_text = re.sub(
    r"^const (generateToken|generateBase32Secret|encryptSecret|decryptSecret|getMfaKey|totpVerify|totpVerifyAsync|sendEmail) =",
    r"export const \1 =",
    helper_text,
    flags=re.M,
)

open("src/routes/auth/_helpers.ts", "w").write(
    'import { z } from "zod";\n'
    'import type { Bindings } from "../../lib/types";\n\n'
    'export type JwtPayloadLite = { mfa_pending?: boolean; refresh?: boolean; userId: string; tenantId: string; role: string };\n\n'
    + schema_text
    + "\n\n"
    + helper_text
    + "\n"
)

helper_names = (
    "signupSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema, mfaVerifySetupSchema, "
    "mfaDisableSchema, mfaVerifyLoginSchema, mfaRecoverSchema, mfaRegenerateSchema, refreshSchema, "
    "changePasswordSchema, changeEmailSchema, acceptInviteSchema, sha256, generateToken, "
    "generateBase32Secret, encryptSecret, decryptSecret, getMfaKey, totpVerify, totpVerifyAsync, sendEmail"
)

def make_module(name, blocks, rate_lines=()):
    header = '''import { Hono } from "hono";
import type { Context } from "hono";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { neon, neon as neonImport } from "@neondatabase/serverless";
import { authMiddleware, rateLimiter, signJWT, verifyTokenPayload } from "../../middleware/auth";
import { auditLog } from "../../lib/audit";
import type { RouteEnv, Bindings } from "../../lib/types";
import type { JwtPayloadLite } from "./_helpers";
import {
  ''' + helper_names + ''',
} from "./_helpers";

'''
    body = "\n\n".join(b.strip() for b in blocks)
    rate = "\n".join(rate_lines)
    return (
        header
        + "const router = new Hono<RouteEnv>();\n"
        + (rate + "\n" if rate else "")
        + "\n"
        + body
        + f"\n\nexport {{ router as {name}Router }};\n"
    )

# --- Route groups (1-indexed inclusive) ---
signup_login_blocks = [
    block(263, 325),   # POST /signup
    block(326, 421),   # POST /login
    block(931, 989),   # POST /refresh
    block(990, 1008),  # GET /sessions
    block(1009, 1021), # DELETE /sessions/:id
    block(1022, 1045), # DELETE /sessions
    block(1074, 1105), # POST /accept-invite
]
signup_login_rates = [
    'router.use("/signup", rateLimiter(5, 60000));',
    'router.use("/refresh", rateLimiter(30, 60000));',
]

verification_blocks = [
    block(422, 445),   # GET /verify-email
    block(446, 484),   # POST /resend-verification
    block(485, 511),   # POST /forgot-password
    block(512, 547),   # POST /reset-password
    block(599, 603),   # changeEmailSchema
    block(604, 650),   # POST /change-email
]
# Remove schema block from verification because it lives in _helpers
verification_blocks = [b for i, b in enumerate(verification_blocks) if i != 4]
verification_rates = ['router.use("/forgot-password", rateLimiter(3, 300000));']

mfa_blocks = [
    block(651, 675),   # POST /mfa/setup
    block(676, 725),   # POST /mfa/verify-setup
    block(726, 766),   # POST /mfa/disable
    block(767, 838),   # POST /mfa/verify-login
    block(839, 892),   # POST /mfa/recover
    block(893, 930),   # POST /mfa/regenerate-recovery-codes
    block(1058, 1066), # GET /mfa/status
    block(1106, 1110), # POST /revoke-all
    block(1111, 1148), # POST /mfa/step-up
]
mfa_rates = ['router.use("/mfa/verify-login", rateLimiter(10, 60000));']

me_blocks = [
    block(554, 598),   # POST /change-password (schema in _helpers)
    block(1046, 1057), # GET /me
]

open("src/routes/auth/signup-login.ts", "w").write(make_module("signupLogin", signup_login_blocks, signup_login_rates))
open("src/routes/auth/verification.ts", "w").write(make_module("verification", verification_blocks, verification_rates))
open("src/routes/auth/mfa.ts", "w").write(make_module("mfa", mfa_blocks, mfa_rates))
open("src/routes/auth/me.ts", "w").write(make_module("me", me_blocks))

open("src/routes/auth.ts", "w").write('''import { Hono } from "hono";
import { signupLoginRouter } from "./auth/signup-login";
import { verificationRouter } from "./auth/verification";
import { mfaRouter } from "./auth/mfa";
import { meRouter } from "./auth/me";
import type { RouteEnv } from "../lib/types";

const router = new Hono<RouteEnv>();
router.route("/", signupLoginRouter);
router.route("/", verificationRouter);
router.route("/", mfaRouter);
router.route("/", meRouter);

export { router as authRouter };
''')
print("auth split written")

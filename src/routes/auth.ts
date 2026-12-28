// Auth router composition and session route mounting.
import { Hono } from "hono";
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

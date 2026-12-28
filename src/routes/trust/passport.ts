// Trust passport PDF route.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware, requireScope } from "../../middleware/auth";
import { ensureV3Tables, computeTrustDelta } from "../../lib/trust-graph-v3";
import { recordTrustCenterViewed } from "../../lib/trust";
import type { RouteEnv } from "../../lib/types";
import { parseFindings, countSeverities, computeTrustScore } from "./_helpers";

const router = new Hono<RouteEnv>();

export { router as passportRouter };

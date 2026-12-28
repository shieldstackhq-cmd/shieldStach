#!/usr/bin/env python3
import os

src = open("src/routes/trust.ts").read().splitlines()
def block(a, b):
    # 1-indexed inclusive
    return "\n".join(src[a - 1:b])

os.makedirs("src/routes/trust", exist_ok=True)

helpers = block(9, 36)
helpers = helpers.replace("type Severity =", "export type Severity =", 1)
helpers = helpers.replace("function parseFindings(", "export function parseFindings(", 1)
helpers = helpers.replace("function countSeverities(", "export function countSeverities(", 1)
compute = block(721, 774)
compute = compute.replace("async function computeTrustScore(", "export async function computeTrustScore(", 1)

open("src/routes/trust/_helpers.ts", "w").write(
    'import type { NeonQueryFunction } from "@neondatabase/serverless";\n\n'
    + helpers
    + "\n\n"
    + compute.replace('import("@neondatabase/serverless").NeonQueryFunction<false, false>', "NeonQueryFunction<false, false>")
    + "\n"
)

header = '''import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware, requireScope } from "../../middleware/auth";
import { ensureV3Tables, computeTrustDelta } from "../../lib/trust-graph-v3";
import { recordTrustCenterViewed } from "../../lib/trust";
import type { RouteEnv } from "../../lib/types";
import { parseFindings, countSeverities, computeTrustScore } from "./_helpers";

'''

def make_module(name, blocks):
    body = "\n\n".join(black_str for black_str in blocks)
    return (
        header
        + f"const router = new Hono<RouteEnv>();\n\n"
        + body.strip()
        + f"\n\nexport {{ router as {name}Router }};\n"
    )

score_blocks = [block(38, 194), block(195, 213)]
graph_blocks = [block(399, 716)]
public_blocks = [block(214, 286), block(331, 398), block(816, 873)]
badge_blocks = [block(775, 815)]
deflects_blocks = [block(287, 330)]

open("src/routes/trust/score.ts", "w").write(make_module("score", score_blocks))
open("src/routes/trust/graph.ts", "w").write(make_module("graph", graph_blocks))
open("src/routes/trust/public.ts", "w").write(make_module("public", public_blocks))
open("src/routes/trust/badge.ts", "w").write(make_module("badge", badge_blocks))
open("src/routes/trust/deflects.ts", "w").write(make_module("deflects", deflects_blocks))
open("src/routes/trust/passport.ts", "w").write(
    header + "const router = new Hono<RouteEnv>();\n\nexport { router as passportRouter };\n"
)

open("src/routes/trust.ts", "w").write('''import { Hono } from "hono";
import { scoreRouter } from "./trust/score";
import { graphRouter } from "./trust/graph";
import { publicRouter } from "./trust/public";
import { passportRouter } from "./trust/passport";
import { badgeRouter } from "./trust/badge";
import { deflectsRouter } from "./trust/deflects";
import type { RouteEnv } from "../lib/types";

const router = new Hono<RouteEnv>();
router.route("/", scoreRouter);
router.route("/", graphRouter);
router.route("/", publicRouter);
router.route("/", passportRouter);
router.route("/", badgeRouter);
router.route("/", deflectsRouter);

export { router as trustRouter };
''')
print("trust split written")

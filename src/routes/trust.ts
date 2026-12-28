// Trust router composition over score, graph, public, badge, deflects, and passport modules.
import { Hono } from "hono";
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

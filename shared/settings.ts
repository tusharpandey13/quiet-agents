import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

/** "Quiet agent turns": agent-to-agent traffic shows as at most one muted line per turn. On by default. */
export const quietSettings = defineSettings({
  id: "quiet-turns",
  scope: "host",
  version: 1,
  schema: z.object({ quietTurns: z.boolean().default(true) }),
});

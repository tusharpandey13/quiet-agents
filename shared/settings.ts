import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

/** "Quiet agent turns": peer lines show sender names, and agents put the message for the person last in a turn. Off by default. */
export const quietSettings = defineSettings({
  id: "quiet-turns",
  scope: "host",
  version: 1,
  schema: z.object({ quietTurns: z.boolean().default(false) }),
});

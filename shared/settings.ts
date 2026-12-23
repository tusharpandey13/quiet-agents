import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

/** showAgentRows: off by default; agent-to-CEO bus deliveries and "to agent" replies are drawn as nothing. On draws them as one line again. */
/** "Message for you comes last": on by default; turn it off to stop adding the ordering rule to new agents. */
export const quietSettings = defineSettings({
  id: "quiet-turns",
  scope: "host",
  version: 1,
  schema: z.object({ orderLast: z.boolean().default(true), showAgentRows: z.boolean().default(false) }),
});

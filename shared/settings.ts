import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

/**
 * orderLast: "Message for you comes last", on by default; turn it off to stop adding the ordering rule to new agents.
 * show*: agent-only (including prompts one agent sends another) traffic (bus deliveries, replies to agents, notices, heartbeats) draws nothing by default; turn a class on to see it as one line.
 */
export const quietSettings = defineSettings({
  id: "quiet-turns",
  scope: "host",
  version: 1,
  schema: z.object({
    orderLast: z.boolean().default(true),
    showAgentMessages: z.boolean().default(false),
    showBus: z.boolean().default(false),
    showReplies: z.boolean().default(false),
    showNotices: z.boolean().default(false),
    showHeartbeats: z.boolean().default(false),
  }),
});

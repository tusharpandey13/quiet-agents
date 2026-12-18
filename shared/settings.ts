import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

/** "Message for you comes last": on by default; turn it off to stop adding the ordering rule to new agents. */
export const quietSettings = defineSettings({
  id: "quiet-turns",
  scope: "host",
  version: 1,
  schema: z.object({ orderLast: z.boolean().default(true) }),
});

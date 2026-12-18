// Pure rules: which timeline items become a collapsed row, which disappear. No React, no Node.
import type { PluginTimelineTransformResult } from "@getpaseo/plugin";
import { z } from "zod";

export const ROW_KIND = "quiet-agents-row";
export const ROW_VERSION = 1;

export const rowSchema = z.object({
  /** "message" for a peer message, "heartbeat", "reply", or the notice event (errored, needs permission, closed). */
  event: z.string(),
  sender: z.string(),
  /** The sending agent's id, when known; with "Quiet agent turns" on the row shows its current name. */
  senderId: z.string().optional(),
  text: z.string(),
});
export type Row = z.infer<typeof rowSchema>;

const HIDE: PluginTimelineTransformResult = { items: [] };

/** Notices Paseo sends when another agent's turn ends; they carry nothing for a person. */
const HIDDEN_NOTICES = new Set(["agent_finished"]);
/** Notices worth a collapsed line: something went wrong or needs attention. */
const COLLAPSED_NOTICES: Record<string, string> = {
  agent_errored: "errored",
  agent_needs_permission: "needs permission",
  agent_closed: "closed",
};

type ToolCallLike = {
  name?: unknown;
  agentMessage?: { sender?: { id?: unknown; title?: unknown }; text?: unknown };
  detail?: { type?: unknown; label?: unknown; text?: unknown };
};

const str = (v: unknown): string => (typeof v === "string" ? v : "");

function row(event: string, sender: string, text: string, senderId?: string): PluginTimelineTransformResult {
  const data: Row = senderId ? { event, sender, senderId, text } : { event, sender, text };
  return { items: [{ type: "plugin", kind: ROW_KIND, version: ROW_VERSION, data }] };
}

/** A tool_call item: peer messages and heartbeats collapse, turn-end notices vanish, other notices collapse. Undefined leaves it alone. */
export function transformToolCall(item: unknown): PluginTimelineTransformResult | undefined {
  const t = item as ToolCallLike | null;
  const name = str(t?.name);
  if (name === "agent_message") {
    const m = t?.agentMessage;
    const sender = str(m?.sender?.title) || str(m?.sender?.id) || "agent";
    const text = str(m?.text) || str(t?.detail?.text);
    return row("message", sender, text, str(m?.sender?.id) || undefined);
  }
  if (name === "heartbeat") {
    // Paseo's text: `Schedule "<name>" fired (id=…, run=…).` then the heartbeat's prompt.
    const raw = str(t?.detail?.text);
    const sched = /Schedule "([^"]+)"/.exec(raw)?.[1] ?? "heartbeat";
    const prompt = raw.split("\n").slice(1).join("\n");
    return row("heartbeat", sched, prompt);
  }
  if (HIDDEN_NOTICES.has(name)) return HIDE;
  const event = COLLAPSED_NOTICES[name];
  if (event) return row(event, str(t?.detail?.label) || "agent", str(t?.detail?.text));
  return undefined;
}

/** Agents start a message whose audience is not a person with this marker. `[peer]` is the older spelling. */
export const AGENT_MARKS = ["[agent]", "[peer]"] as const;

/** Appended to every agent's system prompt by the server entry, so agents emit the marker. */
export const PEER_RULE = [
  "Audience marker: every message you write is either for the person reading this chat or not.",
  "If it is not for that person (it is for another agent, answers a heartbeat or a notice, or is for nobody), start it with `[agent]`.",
  "This applies to every message, including notes between tool calls, whatever started your turn.",
  "Messages for the person carry no marker, even in a turn another agent started (for example, a card you show them).",
  "The app collapses `[agent]` messages to one line and hides an `[agent]` message with nothing after the marker.",
].join(" ");

/**
 * Added with "Quiet agent turns" on. Paseo's "Collapse turns" folds everything before a turn's last message, so a
 * trailing `[agent]` note would fold the message meant for the person.
 */
export const ORDER_RULE = [
  "Order within a turn: when a turn has a message for the person, write it as your last message of the turn.",
  "Put `[agent]` notes and messages to other agents before it, never after it.",
].join(" ");

/**
 * An agent's reply: a bare acknowledgement ("·") vanishes; a reply that starts with the peer marker
 * collapses to one line, or vanishes when nothing follows the marker.
 */
export function transformAssistant(item: unknown): PluginTimelineTransformResult | undefined {
  const text = str((item as { text?: unknown } | null)?.text).trim();
  if (text === "·") return HIDE;
  const mark = AGENT_MARKS.find((m) => text.startsWith(m));
  if (!mark) return undefined;
  const rest = text.slice(mark.length).trim();
  return rest === "" || rest === "·" ? HIDE : row("reply", "", rest);
}

/** Text a machine notice starts with: the agent marker, sentinel's tag, or Paseo's agent-message wrapper. */
const NOTICE_START = /^(\[agent\]|\[peer\]|\[sentinel\]|<paseo-message\s+kind="agent-)/;

/**
 * A user-role item that is a machine notice (prompt-reaper, sentinel/conform wakes) collapses to one line;
 * a notice with nothing after its marker vanishes. The timeline carries no sender field for user items, so this
 * matches the start of the text only: "[agent]" mid-text, or after a leading space, is a real message and stays whole.
 */
export function transformUser(item: unknown): PluginTimelineTransformResult | undefined {
  const text = str((item as { text?: unknown } | null)?.text);
  const m = NOTICE_START.exec(text);
  if (!m) return undefined;
  const wrapper = m[1].startsWith("<");
  const rest = (wrapper ? text : text.slice(m[1].length)).trim();
  if (rest === "" || rest === "·") return HIDE;
  return row("notice", "", rest);
}

/** The one line shown while collapsed. `name` overrides the stored sender (a resolved agent name). */
export function summary(r: Row, name?: string): string {
  const first = r.text.split("\n").find((l) => l.trim() !== "")?.trim() ?? "";
  const cut = first.length > 90 ? `${first.slice(0, 89)}…` : first;
  if (r.event === "notice") return `⇄ notice${cut ? ` · ${cut}` : ""}`;
  if (r.event === "reply") return `↩ to agent${cut ? ` · ${cut}` : ""}`;
  if (r.event === "heartbeat") return `⏱ ${r.sender}${cut ? ` · ${cut}` : ""}`;
  const what = r.event === "message" ? "" : ` ${r.event}`;
  return `⇄ ${name || r.sender}${what}${cut ? ` · ${cut}` : ""}`;
}

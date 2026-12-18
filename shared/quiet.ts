// Pure rules: which timeline items become a collapsed row, which disappear. No React, no Node.
import type { PluginTimelineTransformResult } from "@getpaseo/plugin";
import { z } from "zod";

export const ROW_KIND = "quiet-agents-row";
export const ROW_VERSION = 1;

export const rowSchema = z.object({
  /** "message" for a peer message, "heartbeat", "reply", or the notice event (errored, needs permission, closed). */
  event: z.string(),
  sender: z.string(),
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

function row(event: string, sender: string, text: string): PluginTimelineTransformResult {
  return { items: [{ type: "plugin", kind: ROW_KIND, version: ROW_VERSION, data: { event, sender, text } }] };
}

/** Tools an agent uses to talk to another agent or to wake itself; a person gets nothing from the call. */
const AGENT_MESSAGING_TOOL = /(^|__)(send_agent_prompt|message_agent|wake_at|SendMessage)$/;

/**
 * A tool_call item: peer messages and heartbeats collapse, turn-end notices vanish, other notices collapse.
 * With `quiet`, peer messages and heartbeats are left to Paseo and agent-messaging tool calls vanish.
 * Undefined leaves the item alone.
 */
export function transformToolCall(item: unknown, quiet = false): PluginTimelineTransformResult | undefined {
  const t = item as ToolCallLike | null;
  const name = str(t?.name);
  // Quiet: leave peer messages and heartbeats to Paseo. They start a turn there, which is what lets its
  // "collapse turns" fold the rest of the turn into one line. A plugin row would not start a turn.
  if (quiet && (name === "agent_message" || name === "heartbeat")) return undefined;
  if (name === "agent_message") {
    const m = t?.agentMessage;
    const text = str(m?.text) || str(t?.detail?.text);
    return row("message", str(m?.sender?.title) || str(m?.sender?.id) || "agent", text);
  }
  if (name === "heartbeat") {
    // Paseo's text: `Schedule "<name>" fired (id=…, run=…).` then the heartbeat's prompt.
    const raw = str(t?.detail?.text);
    const sched = /Schedule "([^"]+)"/.exec(raw)?.[1] ?? "heartbeat";
    const prompt = raw.split("\n").slice(1).join("\n");
    return row("heartbeat", sched, prompt);
  }
  if (HIDDEN_NOTICES.has(name)) return HIDE;
  if (quiet && AGENT_MESSAGING_TOOL.test(name) && (item as { status?: unknown }).status !== "failed") return HIDE;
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
 * An agent's reply: a bare acknowledgement ("·") vanishes; a reply that starts with the peer marker
 * collapses to one line, or vanishes when nothing follows the marker. With `quiet` it vanishes either way.
 */
export function transformAssistant(item: unknown, quiet = false): PluginTimelineTransformResult | undefined {
  const text = str((item as { text?: unknown } | null)?.text).trim();
  if (text === "·") return HIDE;
  const mark = AGENT_MARKS.find((m) => text.startsWith(m));
  if (!mark) return undefined;
  const rest = text.slice(mark.length).trim();
  return quiet || rest === "" || rest === "·" ? HIDE : row("reply", "", rest);
}

/** The one line shown while collapsed. */
export function summary(r: Row): string {
  const first = r.text.split("\n").find((l) => l.trim() !== "")?.trim() ?? "";
  const cut = first.length > 90 ? `${first.slice(0, 89)}…` : first;
  if (r.event === "reply") return `↩ to agent${cut ? ` · ${cut}` : ""}`;
  if (r.event === "heartbeat") return `⏱ ${r.sender}${cut ? ` · ${cut}` : ""}`;
  const what = r.event === "message" ? "" : ` ${r.event}`;
  return `⇄ ${r.sender}${what}${cut ? ` · ${cut}` : ""}`;
}

// Pure rules: which timeline items become a collapsed row, which disappear. No React, no Node.
import type { PluginTimelineTransformResult } from "@getpaseo/plugin";
import { z } from "zod";

export const ROW_KIND = "quiet-agents-row";
export const ROW_VERSION = 1;

export const rowSchema = z.object({
  /** "message" for a peer message, "heartbeat", "reply", or the notice event (errored, needs permission, closed). */
  event: z.string().catch("message"),
  sender: z.string().catch(""),
  /** The sending agent's id, when known. */
  senderId: z.string().optional().catch(undefined),
  text: z.string().catch(""),
  /** Class of agent-only traffic. The row view draws nothing for a row with a class unless that class's "show" setting is on. */
  hide: z.enum(["bus", "reply", "notice", "heartbeat", "message"]).optional().catch(undefined),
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

function row(event: string, sender: string, text: string, senderId?: string, hide?: Row["hide"]): PluginTimelineTransformResult {
  const data: Row = { event, sender, text, ...(senderId ? { senderId } : {}), ...(hide ? { hide } : {}) };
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
    return row("message", sender, text, str(m?.sender?.id) || undefined, "message");
  }
  if (name === "heartbeat") {
    // Paseo's text: `Schedule "<name>" fired (id=…, run=…).` then the heartbeat's prompt.
    const raw = str(t?.detail?.text);
    const sched = /Schedule "([^"]+)"/.exec(raw)?.[1] ?? "heartbeat";
    const prompt = raw.split("\n").slice(1).join("\n");
    return row("heartbeat", sched, prompt, undefined, "heartbeat");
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
 * Added unless "Message for you comes last" is turned off. Paseo's "Collapse turns" folds everything before a turn's last message, so a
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
  return rest === "" || rest === "·" ? HIDE : row("reply", "", rest, undefined, "reply");
}

/** Text a machine notice starts with: the agent marker, sentinel's tag, or Paseo's agent-message wrapper. */
const NOTICE_START = /^(\[agent\]|\[peer\]|\[sentinel\]|<paseo-message\s+kind="agent-|bus\/[0-9a-f]{8} from (?:parent|worker|peer|unrelated|bus) agent:|digest: |not sent: bus\/)/;

/**
 * One rule for injected alarms and wakes: a leading `[tag]` (one line, at most 80 characters) whose tag names a machine source: an
 * alarm/wake/notice/digest word, a CH-/F-number, a known injector (sentinel, reaper, pcic, box-admit), or an UPPER-CASE-KEBAB name.
 * Residual risk: an owner message that opens with such a tag (for example "[WIP-NOTES] ..." or "[F2 fix] ...") is hidden until
 * "Show agent notices" is on; the agent still receives it. Plain "[x]" or "[todo]" lines do not match.
 */
const MACHINE_TAG = /^\[(?=[^\]\n]*(?:\b(?:alarm|wake|notice|digest|heartbeat)\b|\bCH-\d|\bF\d+\b|sentinel|reaper|pcic|box-admit|\b[A-Z]{3,}(?:-[A-Z]{2,})+\b))[^\]\n]{1,80}\]/i;
const FIXED_MARKERS = new Set(["[agent]", "[peer]", "[sentinel]"]);

/** The marker a machine notice starts with, or undefined for any other text. */
function noticeMarker(text: string): string | undefined {
  const m = NOTICE_START.exec(text);
  if (m) return m[1];
  // The tag test is case-sensitive for the UPPER-CASE-KEBAB branch only; the rest are matched case-insensitively above.
  const t = MACHINE_TAG.exec(text)?.[0];
  if (!t) return undefined;
  const inner = t.slice(1, -1);
  const lower = /\b(?:alarm|wake|notice|digest|heartbeat)\b|\bCH-\d|\bF\d+\b|sentinel|reaper|pcic|box-admit/i.test(inner);
  return lower || /\b[A-Z]{3,}(?:-[A-Z]{2,})+\b/.test(inner) ? t : undefined;
}

/**
 * A user-role item that is a machine notice (prompt-reaper, sentinel/conform wakes) collapses to one line;
 * a notice with nothing after its marker vanishes. The timeline carries no sender field for user items, so this
 * matches the start of the text only: "[agent]" mid-text, or after a leading space, is a real message and stays whole.
 */
export function transformUser(item: unknown): PluginTimelineTransformResult | undefined {
  const text = str((item as { text?: unknown } | null)?.text);
  const marker = noticeMarker(text);
  if (!marker) return undefined;
  const wrapper = keepsFrame(marker); // bus frames and machine tags keep their first line in the row
  const rest = (wrapper ? text : text.slice(marker.length)).trim();
  if (rest === "" || rest === "·") return HIDE;
  return row("notice", "", text.trim(), undefined, BUS_START.test(marker) ? "bus" : "notice");
}

/** Bus traffic (coord-batch): a frame header, a digest line, or a sender's "not sent" notice. */
const BUS_START = /^(?:bus\/|digest: |not sent: bus\/)/;
/** Markers whose own text is part of the line, so the row keeps the whole first line. */
const keepsFrame = (marker: string): boolean =>
  marker.startsWith("<") || BUS_START.test(marker) || (marker.startsWith("[") && !FIXED_MARKERS.has(marker));

/** Paseo agent ids are UUIDs. The row shows a resolved name in place of each one. */
// Also the 8-character form a bus frame uses: `agent:e1106ab6`. That one is a prefix, matched against the agent list.
export const ID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|(?<=\bagent:)[0-9a-f]{8}(?![0-9a-f-])/gi;

/** Splits text into plain strings and agent ids, in order. `short` marks an 8-character prefix. */
export function splitIds(text: string): Array<string | { id: string; short?: true }> {
  const out: Array<string | { id: string; short?: true }> = [];
  let at = 0;
  for (const m of text.matchAll(ID_RE)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    out.push(m[0].length === 8 ? { id: m[0], short: true } : { id: m[0] });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

/** Cuts `s` to about `max` characters; a cut that lands inside an agent id moves to the id's end so it can be resolved. */
function cutLine(s: string, max: number): string {
  if (s.length <= max) return s;
  let end = max - 1;
  for (const m of s.matchAll(ID_RE)) if (m.index < end && m.index + m[0].length > end) end = m.index + m[0].length;
  return end >= s.length ? s : `${s.slice(0, end)}…`;
}

/** The first line of a notice, without its marker. */
function noticeBody(text: string): string {
  const marker = noticeMarker(text);
  return marker && !keepsFrame(marker) ? text.slice(marker.length) : text;
}

/** The one line shown while collapsed. Agent ids in it are still raw; the row resolves them to names. */
export function summary(r: Row): string {
  const body = r.event === "notice" ? noticeBody(r.text) : r.text;
  const first = body.split("\n").find((l) => l.trim() !== "")?.trim() ?? "";
  const cut = cutLine(first, 90);
  if (r.event === "notice") return `⇄ notice${cut ? ` · ${cut}` : ""}`;
  if (r.event === "reply") return `↩ to agent${cut ? ` · ${cut}` : ""}`;
  if (r.event === "heartbeat") return `⏱ ${r.sender}${cut ? ` · ${cut}` : ""}`;
  const what = r.event === "message" ? "" : ` ${r.event}`;
  return `⇄ ${r.sender}${what}${cut ? ` · ${cut}` : ""}`;
}

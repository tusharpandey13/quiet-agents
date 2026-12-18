import { test } from "node:test";
import assert from "node:assert/strict";
import { transformAssistant, transformToolCall } from "../shared/quiet.ts";

const HIDE = { items: [] };
const call = (name: string, extra: object = {}) => ({ type: "tool_call", name, status: "completed", ...extra });

test("quiet: [agent] replies vanish, unmarked messages stay", () => {
  assert.deepEqual(transformAssistant({ text: "[agent] on it" }, true), HIDE);
  assert.deepEqual(transformAssistant({ text: "[peer] on it" }, true), HIDE);
  assert.equal(transformAssistant({ text: "Here is your card" }, true), undefined);
  assert.equal(transformAssistant({ text: "agent [agent] mid-text" }, true), undefined);
  assert.deepEqual(transformAssistant({ text: "·" }, true), HIDE);
});

test("not quiet: [agent] replies still collapse to one row", () => {
  const r = transformAssistant({ text: "[agent] on it" }, false);
  assert.equal((r?.items[0] as { data: { event: string } }).data.event, "reply");
});

test("quiet: agent-messaging tool calls vanish, others stay", () => {
  for (const n of ["mcp__paseo__send_agent_prompt", "mcp__paseo__message_agent", "SendMessage", "mcp__paseo__wake_at"])
    assert.deepEqual(transformToolCall(call(n), true), HIDE, n);
  assert.equal(transformToolCall(call("Bash"), true), undefined);
  assert.equal(transformToolCall(call("mcp__paseo__list_agents"), true), undefined);
  assert.equal(transformToolCall(call("mcp__paseo__send_agent_prompt"), false), undefined);
});

test("quiet: a failed messaging call stays visible", () => {
  assert.equal(transformToolCall(call("SendMessage", { status: "failed", error: "x" }), true), undefined);
});

test("quiet: peer messages and heartbeats are left to Paseo (they start the turn it folds)", () => {
  const m = call("agent_message", { agentMessage: { sender: { id: "a1" }, text: "hi" } });
  assert.equal(transformToolCall(m, true), undefined);
  assert.equal(transformToolCall(call("heartbeat"), true), undefined);
  assert.equal((transformToolCall(m, false)?.items[0] as { data: { event: string } }).data.event, "message");
});

test("quiet: errors and permission notices stay visible", () => {
  assert.equal((transformToolCall(call("agent_errored", { detail: { label: "x", text: "boom" } }), true)?.items.length), 1);
  assert.equal((transformToolCall(call("agent_needs_permission"), true)?.items.length), 1);
});


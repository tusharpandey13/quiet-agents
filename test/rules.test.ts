import { test } from "node:test";
import assert from "node:assert/strict";
import { ORDER_RULE, PEER_RULE, summary, transformAssistant, transformToolCall, transformUser, type Row } from "../shared/quiet.ts";

const call = (name: string, extra: object = {}) => ({ type: "tool_call", name, status: "completed", ...extra });
const data = (r: ReturnType<typeof transformToolCall>) => r?.items[0]?.data as Row;

test("peer message rows carry the sender id; the line falls back to the stored sender", () => {
  const titled = data(transformToolCall(call("agent_message", { agentMessage: { sender: { id: "a1", title: "Ops" }, text: "hi" } })));
  assert.deepEqual(titled, { event: "message", sender: "Ops", senderId: "a1", text: "hi" });
  assert.equal(summary(titled), "⇄ Ops · hi");
  const bare = data(transformToolCall(call("agent_message", { agentMessage: { sender: { id: "a1" }, text: "hi" } })));
  assert.equal(summary(bare), "⇄ a1 · hi");
  assert.equal(summary(bare, "Ops"), "⇄ Ops · hi");
});

test("[agent] replies stay one row (kept inside the turn's fold), unmarked messages are untouched", () => {
  assert.equal(data(transformAssistant({ text: "[agent] on it" }))?.event, "reply");
  assert.equal(transformAssistant({ text: "Here is your card" }), undefined);
  assert.deepEqual(transformAssistant({ text: "[agent]" }), { items: [] });
});

test("machine notices in user turns collapse; real owner messages never do", () => {
  const u = (text: string) => transformUser({ type: "user_message", text });
  const reaper = u('[agent] PROMPT-REAPER: agent 2b57 "enforcement backend" had a permission prompt pending over 1 min: cancelled.\ntool: Bash\ncall: ls');
  assert.equal(data(reaper)?.event, "notice");
  assert.match(summary(data(reaper)), /^⇄ notice · PROMPT-REAPER: agent 2b57 .*…$/);
  assert.ok(!summary(data(reaper)).includes("\n"));
  assert.equal(data(u("[agent] SENTINEL wake: lead idle 20 min with open goals"))?.event, "notice");
  assert.equal(data(u("[sentinel] conform: role-guard drift on agent 9"))?.event, "notice");
  assert.equal(data(u('<paseo-message kind="agent-message" source-agent-id="x"/>'))?.event, "notice");
  assert.equal(u("Please check the [agent] marker handling"), undefined);
  assert.equal(u("Your priorities are aligned?"), undefined);
  assert.equal(u(" [agent] typed with a leading space"), undefined);
  assert.equal(u(""), undefined);
  assert.deepEqual(u("[agent]"), { items: [] });
  assert.deepEqual(u("[sentinel]  "), { items: [] });
});

test("other tool calls are untouched", () => {
  assert.equal(transformToolCall(call("Bash")), undefined);
  assert.equal(transformToolCall(call("mcp__paseo__send_agent_prompt")), undefined);
});

test("the ordering rule asks for the person's message last", () => {
  assert.match(ORDER_RULE, /last message of the turn/);
  assert.ok(!PEER_RULE.includes(ORDER_RULE));
});

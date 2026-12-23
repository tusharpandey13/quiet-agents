import { test } from "node:test";
import assert from "node:assert/strict";
import { ORDER_RULE, PEER_RULE, splitIds, summary, transformAssistant, transformToolCall, transformUser, type Row } from "../shared/quiet.ts";

const call = (name: string, extra: object = {}) => ({ type: "tool_call", name, status: "completed", ...extra });
const data = (r: ReturnType<typeof transformToolCall>) => r?.items[0]?.data as Row;

test("peer message rows carry the sender id; the line falls back to the stored sender", () => {
  const titled = data(transformToolCall(call("agent_message", { agentMessage: { sender: { id: "a1", title: "Ops" }, text: "hi" } })));
  assert.deepEqual(titled, { event: "message", sender: "Ops", senderId: "a1", text: "hi", hide: "message" });
  assert.equal(summary(titled), "⇄ Ops · hi");
  const bare = data(transformToolCall(call("agent_message", { agentMessage: { sender: { id: "a1" }, text: "hi" } })));
  assert.equal(summary(bare), "⇄ a1 · hi");
});

const ID = "0d9a4b7c-1e2f-4a3b-8c5d-6e7f8a9b0c1d";

test("agent ids in lines are found, so the row can show names; a cut never splits an id", () => {
  assert.deepEqual(splitIds(`⇄ ${ID} · hi`), ["⇄ ", { id: ID }, " · hi"]);
  assert.deepEqual(splitIds("no ids here"), ["no ids here"]);
  const bare = data(transformToolCall(call("agent_message", { agentMessage: { sender: { id: ID }, text: "x" } })));
  assert.deepEqual(splitIds(summary(bare)).filter((p) => typeof p !== "string"), [{ id: ID }]);
  const late = data(transformUser({ type: "user_message", text: `[agent] ${"w".repeat(80)} ${ID} done` }));
  assert.ok(splitIds(summary(late)).some((p) => typeof p !== "string" && p.id === ID));
});

test("every collapsed kind keeps its full text for the tap, and its line is one line", () => {
  const long = "line one\nline two";
  const rows: Row[] = [
    data(transformToolCall(call("agent_message", { agentMessage: { sender: { id: "a", title: "Ops" }, text: long } }))),
    data(transformToolCall(call("heartbeat", { detail: { text: `Schedule "tick" fired (id=1).\n${long}` } }))),
    data(transformToolCall(call("agent_errored", { detail: { label: "Ops", text: long } }))),
    data(transformAssistant({ text: `[agent] ${long}` })),
    data(transformUser({ type: "user_message", text: `[agent] ${long}` })),
  ];
  for (const r of rows) {
    assert.ok(r.text.includes("line two"), r.event);
    assert.ok(!summary(r).includes("\n"), r.event);
  }
  assert.ok(data(transformUser({ type: "user_message", text: "[sentinel] wake" })).text.startsWith("[sentinel]"));
  assert.equal(summary(rows[3]), "↩ to agent · line one");
  assert.equal(summary(rows[1]), "⏱ tick · line one");
});

test("only empty replies and finished notices are hidden", () => {
  assert.deepEqual(transformToolCall(call("agent_finished")), { items: [] });
  assert.deepEqual(transformAssistant({ text: "·" }), { items: [] });
  assert.deepEqual(transformAssistant({ text: "[peer] ·" }), { items: [] });
  assert.equal(data(transformToolCall(call("agent_closed")))?.event, "closed");
});

test("the ordering rule is on by default and can be turned off", async () => {
  const { quietSettings } = await import("../shared/settings.ts");
  const schema = (quietSettings as unknown as { schema: { parse(v: unknown): { orderLast: boolean } } }).schema;
  assert.equal(schema.parse({}).orderLast, true);
  assert.equal(schema.parse({ quietTurns: false }).orderLast, true);
  assert.equal(schema.parse({ orderLast: false }).orderLast, false);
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
  const bus = u("bus/19f1e26a from worker agent:e1106ab6 type=result\nfull text: /var/lib/paseo/.paseo/plugin-data/paseo-pipeline/coord-batch/full/x.txt");
  assert.equal(data(bus)?.event, "notice");
  assert.match(String(data(bus)?.text), /^bus\/19f1e26a from worker agent:e1106ab6 type=result/);
  assert.equal(u("bus/ is a word I typed"), undefined);
  assert.equal(u("Please check the [agent] marker handling"), undefined);
  assert.equal(u("Your priorities are aligned?"), undefined);
  assert.equal(u(" [agent] typed with a leading space"), undefined);
  assert.equal(u(""), undefined);
  assert.deepEqual(u("[agent]"), { items: [] });
  assert.deepEqual(u("[sentinel]  "), { items: [] });
});

test("agent-only traffic carries its class; owner-facing items carry none", () => {
  const u = (text: string) => transformUser({ type: "user_message", text });
  const bus = u("bus/19f1e26a from worker agent:e1106ab6 type=result\nbody");
  assert.equal(data(bus)?.hide, "bus");
  assert.equal(data(bus)?.text.includes("body"), true); // full text still reaches the tap and the context
  assert.equal(data(u("bus/19f1e26a from bus agent:unknown type=info repeat\nx"))?.hide, "bus");
  assert.equal(data(u("digest: 3 items at /var/x/digest.txt"))?.hide, "bus");
  assert.equal(data(u("not sent: bus/19f1e26a, bus/aaaaaaaa (another hook denied it)"))?.hide, "bus");
  assert.equal(data(transformAssistant({ text: "[agent] on it" }))?.hide, "reply");
  assert.equal(data(transformAssistant({ text: "[peer] on it" }))?.hide, "reply");
  assert.equal(data(u("[agent] PROMPT-REAPER: x"))?.hide, "notice");
  assert.equal(data(u("[sentinel] wake x"))?.hide, "notice");
  assert.equal(data(u('<paseo-message kind="agent-message" source-agent-id="x"/>'))?.hide, "notice");
  assert.equal(data(transformToolCall(call("heartbeat", { detail: { text: 'Schedule "t" fired.\nx' } })))?.hide, "heartbeat");
  // direct agent prompts are their own class; attention notices stay visible
  assert.equal(data(transformToolCall(call("agent_message", { agentMessage: { sender: { id: "a", title: "Ops" }, text: "hi" } })))?.hide, "message");
  assert.equal(data(transformToolCall(call("agent_errored", { detail: { label: "Ops", text: "x" } })))?.hide, undefined);
  // bare markers vanish outright
  assert.deepEqual(transformAssistant({ text: "[agent]" }), { items: [] });
  assert.deepEqual(u("[agent]"), { items: [] });
  // owner text never matches
  assert.equal(u("bus/19f1e26a is the id I typed"), undefined);
  assert.equal(u("digest of the day: 3 items"), undefined);
  assert.equal(u("not sent yet"), undefined);
  assert.equal(transformAssistant({ text: "Here is the plan [agent]" }), undefined);
});

test("the row schema never rejects a row (a failed parse shows 'Plugin timeline item unavailable')", async () => {
  const { rowSchema } = await import("../shared/quiet.ts");
  assert.equal(rowSchema.safeParse({ event: "notice", sender: "", text: "x", hide: "bus" }).success, true);
  assert.equal(rowSchema.safeParse({ event: 1, text: null }).success, true);
  assert.equal(rowSchema.safeParse({}).success, true);
});

test("the 8-character agent id of a bus frame is found as a prefix; message ids and plain words are not", () => {
  assert.deepEqual(splitIds("from worker agent:e1106ab6 type=result"), ["from worker agent:", { id: "e1106ab6", short: true }, " type=result"]);
  assert.deepEqual(splitIds("bus/19f1e26a done"), ["bus/19f1e26a done"]);
  assert.deepEqual(splitIds("agent:e1106ab6f"), ["agent:e1106ab6f"]);
  const bus = data(transformUser({ type: "user_message", text: "bus/19f1e26a from worker agent:e1106ab6 type=result\nx" }));
  assert.ok(splitIds(summary(bus)).some((p) => typeof p !== "string" && p.short === true));
});

test("every show setting is off by default", async () => {
  const { quietSettings } = await import("../shared/settings.ts");
  const schema = (quietSettings as unknown as { schema: { parse(v: unknown): Record<string, boolean> } }).schema;
  const d = schema.parse({});
  for (const k of ["showAgentMessages", "showBus", "showReplies", "showNotices", "showHeartbeats"]) assert.equal(d[k], false, k);
  assert.equal(schema.parse({ showBus: true }).showBus, true);
});

test("other tool calls are untouched", () => {
  assert.equal(transformToolCall(call("Bash")), undefined);
  assert.equal(transformToolCall(call("mcp__paseo__send_agent_prompt")), undefined);
});

test("the ordering rule asks for the person's message last", () => {
  assert.match(ORDER_RULE, /last message of the turn/);
  assert.ok(!PEER_RULE.includes(ORDER_RULE));
});

test("injected alarms and wakes with a bracket tag are notices; owner text is not", () => {
  const u = (text: string) => transformUser({ type: "user_message", text });
  const alarm = u("[box-admit-lite F44 alarm, CH-20261219-7] The box is at the out-of-memory line\nmore");
  assert.equal(data(alarm)?.hide, "notice");
  assert.equal(data(alarm)?.text.includes("more"), true); // full text kept for the tap and the receiver
  assert.match(summary(data(alarm)), /^⇄ notice · \[box-admit-lite F44 alarm/); // the tag stays in the line
  assert.equal(data(u("[PROMPT-REAPER] cancelled a prompt"))?.hide, "notice");
  assert.equal(data(u("[digest] 3 items"))?.hide, "notice");
  assert.equal(data(u("[pcic] compact notice"))?.hide, "notice");
  assert.equal(data(u("[heartbeat wake] tick"))?.hide, "notice");
  // residual-risk edge: an owner message opening with a machine-looking tag is matched
  assert.equal(data(u("[F2 fix] please look"))?.hide, "notice");
  // ordinary owner text: no match
  for (const t of ["[todo] buy milk", "[x] done", "[WIP] fix the login", "[1] first point", "Please see [CH-20261219-7] above", "[ok", "[lower-kebab] text", "[a]\nb"]) assert.equal(u(t), undefined, t);
});

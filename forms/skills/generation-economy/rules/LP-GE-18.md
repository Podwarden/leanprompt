---
id: LP-GE-18
title: Replay earlier tool calls as tool calls, not as text
skill: generation-economy
applies_to: [anthropic, openai, gemini, openrouter, deepinfra, deepseek, groq, xai, together, azure-openai, alibaba-model-studio, vercel-ai-gateway, vllm, lm-warden, sglang, any]
saves: none
severity: high
evidence:
  - doc: https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use
    checked: 2026-12-16
  - doc: https://developers.openai.com/api/docs/guides/function-calling
    checked: 2026-12-16
---
## Rule
When a chat agent sends an earlier turn again, send its tool calls and results in the provider's own tool messages, shortened if needed, and never write them as text inside an assistant message. Never show or store as an answer a reply that writes out tool calls nobody made.

## Why
A model treats its own earlier messages as examples of how it answers. To save tokens, apps often drop old tool messages and append a digest to the assistant's text instead: `list_pods({"ns":"web"}) → Found 2 pods…`. The next turn then shows the model that an answer ends in lines like these, and it can write the lines itself, results included, without calling anything.

- **The failure is silent.** The reply is fluent, the finish reason is a normal stop, and the invented result can say that a repair worked. In a production operations agent, two turns in a row reported deleted pods and a fixed service with no tool call in either.
- **It repeats.** The invented log is stored as assistant text and is sent again on the next turn, as one more example.
- **A label does not prevent it.** The digest in that case was marked as untrusted tool output; the model copied the label too.

Providers define the right shape: an assistant message that carries the call, then a result that names the call's id ([providers/anthropic.md](../../leanprompt/facts/providers/anthropic.md), [providers/openai.md](../../leanprompt/facts/providers/openai.md)). Anthropic's documentation warns of the same mechanism for parallel calls: results formatted wrongly in the history teach the model to stop making them.

This is a correctness rule: the harm is a false answer, so it has no token share and the audit records a match as a note that names this rule.

## Detect in code
Find where stored messages become the next request, and look at what happens to tool calls and results there.

Python:
```
rg -n 'tool (results|calls|output)|earlier tool|previous tool|tool_digest|tool_summary' -g '*.py'
rg -n 'role.{0,6}assistant' -g '*.py'
```
TS/JS:
```
rg -n 'tool (results|calls|output)|earlier tool|previous tool|toolDigest|toolSummary' -g '*.{ts,tsx,js,mjs}'
rg -n 'toHistory|buildHistory|convertToModelMessages' -g '*.{ts,tsx,js,mjs}'
```
Go:
```
rg -n 'tool (results|calls|output)|earlier tool|toolDigest|toolSummary' -g '*.go'
```
Shapes: a history function that joins `text` parts and a tool summary into one `content`; a converter that flattens tool messages for a model "without tool support" and is used for models that have it; a transcript stored as plain text, tool lines included, and sent back as assistant messages. Check the other end as well: an agent loop that takes any reply without tool calls as the final answer, with no check for a written-out call.

Related, and weaker: tool calls dropped from the history with nothing in their place. The model then sees answers that state results with no call behind them, and loses the ids it needs.

Not a finding: a digest in a user or system message or in a compaction summary (LP-PC-08), where it is not an example of the assistant's own output; a prompted tool format (ReAct and similar) whose text calls the app parses and runs, as long as the results are never in the assistant's message.

## Fix
```python
# before: the digest becomes part of what "the assistant said"
history.append({"role": "assistant", "content": turn.text + "\n\n" + digest(turn.tools)})

# after: the same shortened data, in the tool messages
history.append({"role": "assistant", "content": None, "tool_calls": [
    {"id": c.id, "type": "function",
     "function": {"name": c.name, "arguments": json.dumps(shorten(c.args))}} for c in turn.tools]})
history += [{"role": "tool", "tool_call_id": c.id, "content": shorten_text(c.result)} for c in turn.tools]
history.append({"role": "assistant", "content": turn.text})
```

Then two guards for what is already stored and for a model that does it anyway:

- Building the history, replace a stored answer that contains a written-out tool log with a short note. Drop the whole answer, because the prose around the log rests on the same invented results.
- In the loop, when a reply contains the pattern and no tool call, retry once with a message that says no tool ran. If it happens again, show an error, not the reply.

## Don't break meaning
Shorten the values inside the arguments, never the JSON text: cut JSON is rejected by the provider or by the chat template. Keep identifiers a later turn must reuse. Give every replayed call exactly one result, and keep the ids the same on every request, or the cached prefix ends there (LP-PC-06). When some calls are left out, say how many in the last result. Redact secrets in arguments by field name as well as by value. Keep the guard's pattern narrow (a call with a JSON argument and a result on one line), so answers that show code are not refused.

## Verify
(a) Provider: run a conversation whose first turn calls a tool and whose second needs one too. The second response has `finish_reason: "tool_calls"` (or `stop_reason: "tool_use"`), and no assistant message in its request contains a tool name followed by arguments and a result. A test on the history function can assert the second part without a model.

(b) leanprompt usage record: turns that should use a tool do not end at once with `finish: "stop"` and a long `output_tokens`. Compare with the app's own count of tool calls for the turn: an answer that reports an action with a count of zero is the failure.

## Waste signal
No token share: an invented result is a correctness problem, so it never enters the score. The audit records a match as a note with `"rule": "LP-GE-18"` and a severity. High: the agent has tools that change things, or people act on its answers. Medium: read-only tools. Low: the text form goes only to a model with no tool support.
<!-- leanprompt:generated v0.1.0-dev.17: written by npx leanprompt install; npx leanprompt update replaces local edits -->

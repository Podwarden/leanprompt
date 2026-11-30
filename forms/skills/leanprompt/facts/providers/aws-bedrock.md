---
provider: aws-bedrock
checked: 2026-11-28
source: https://docs.aws.amazon.com/bedrock/latest/userguide/prompt-caching.html
cache:
  mode: breakpoints
  min_tokens: 4096
  max_breakpoints: 4
  ttl_seconds: 300
---

# Amazon Bedrock (Claude through Converse, InvokeModel and the Messages API)

Status: documented. Not measured here.

Frontmatter `min_tokens: 4096` is the conservative default: the largest per-model minimum for Claude below. Use the per-model value when the model is known. The cache facts below are for Anthropic models on Bedrock; other model families on Bedrock follow their own rows of the same page.

## Cache lifetime and markers

| Fact | Value | Basis |
|---|---|---|
| Without marks | "Anthropic models that support prompt caching on Amazon Bedrock support Explicit Prompt Caching. Requests without cache controls aren't cached." | docs, checked 2026-11-28 |
| Marks, Converse API | a `{"cachePoint": {"type": "default"}}` block in `system`, in a message's `content`, or in `toolConfig.tools` | docs |
| Marks, InvokeModel and Messages API | `cache_control` on content blocks, as on Anthropic's own API ([anthropic.md](anthropic.md)) | docs |
| Automatic caching | one `cache_control` field at the top level of the request; Claude places the checkpoint on the last cacheable block and moves it forward | docs |
| Checkpoints per request | up to 4 for Claude models; with a checkpoint, Claude also reads the longest earlier prefix already cached, so one checkpoint at the end of the stable content is often enough | docs |
| Lifetime | 5 minutes or 1 hour for the Claude models listed below; 1 hour is `"ttl": "1h"` in the `cachePoint` object (Converse) | docs |
| Usage fields (Converse) | `inputTokens`, `cacheReadInputTokens`, `cacheWriteInputTokens`, `cacheDetails` | docs |
| Total input | `inputTokens + cacheReadInputTokens + cacheWriteInputTokens`; with caching on, `inputTokens` counts only the tokens neither read from nor written to the cache | docs |
| Price | three rates: cache write (can be higher than the input rate), cache read, standard input; the rates are on the Bedrock pricing page, not on this one | docs |
| Unsupported model | "Your request must include the cache controls supported by the model and API": send a `cachePoint` only to a model the table below lists | docs |

## Claude models with explicit caching, by minimum (docs, checked 2026-11-28)

All take checkpoints in system, messages and tools, at most 4, lifetime 5 minutes or 1 hour. A model id may carry a Region or global prefix (`us.`, `eu.`, `global.`); an application inference profile ARN does not show the model, so it cannot be matched by name.

| Minimum tokens per checkpoint | Model ids |
|---|---|
| 512 | `anthropic.claude-fable-5-2`, `anthropic.claude-mythos-5-2`, `anthropic.claude-haiku-5-5`, `anthropic.claude-sonnet-5-5`, `anthropic.claude-opus-5-5`, `anthropic.claude-fable-5-1`, `anthropic.claude-mythos-5-1`, `anthropic.claude-fable-5`, `anthropic.claude-mythos-5`, `anthropic.claude-opus-5` |
| 1,024 | `anthropic.claude-opus-4-8`, `anthropic.claude-sonnet-5`, `anthropic.claude-sonnet-4-6` |
| 4,096 | `anthropic.claude-opus-4-7`, `anthropic.claude-opus-4-6-v1`, `anthropic.claude-opus-4-5-20251101-v1:0`, `anthropic.claude-haiku-4-5-20251001-v1:0` |

Not in the table, so no `cachePoint`: Claude Sonnet 4.5, Sonnet 4, Opus 4.1, Opus 4, 3.7 Sonnet and older. A model can also be named in the page's prose and missing from a table (Sonnet 5 appears in the automatic-caching sentence as well); read the whole page before deciding a model is not covered.

OpenAI models on Bedrock use `prompt_cache_breakpoint` and "Converse doesn't support explicit caching" for them (same table).

## Output cap and quota (docs, checked 2026-11-30)

Source: [Understanding token quota management](https://docs.aws.amazon.com/bedrock/latest/userguide/quotas-token-burndown.html).

| Fact | Value | Basis |
|---|---|---|
| Reservation | "The max_tokens value is deducted from your quota at the beginning of each request." The deduction at the start is input tokens plus `max_tokens`; unused tokens are returned when the response ends | docs |
| Consequence | a `max_tokens` far above real output (for example the model maximum on every call) lowers how many requests fit in the tokens-per-minute quota, so requests are throttled earlier; AWS: "try reducing max_tokens to better approximate the size of your completions" | docs |
| Burndown | output tokens count several times against the quota for recent Claude models (10x for Claude Sonnet 5, Opus 5 and Opus 5.5; the page lists each model) | docs |
| Unset limit (LangChain) | `langchain-aws` 1.9.0 sends `max_tokens=1024` on InvokeModel for Anthropic models when none is set, and a model-level `max_tokens` overrides a per-call `bind(max_tokens=...)` | code, langchain_aws/llms/bedrock.py, read 2026-11-30 |
<!-- leanprompt:generated v0.1.0-dev.15: written by npx leanprompt install; npx leanprompt update replaces local edits -->

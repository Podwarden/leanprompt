# leanprompt

**Get more from every LLM call your app makes.**

Skills for your coding agent, by the LM Warden Team, that find where an LLM-powered app pays for tokens it does not need, then fix it with a diff you approve.

[![license: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)
[![ci](https://github.com/Podwarden/leanprompt/actions/workflows/ci.yml/badge.svg)](https://github.com/Podwarden/leanprompt/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/leanprompt)](https://www.npmjs.com/package/leanprompt)

| Without leanprompt | With leanprompt |
|---|---|
| <img width="420" alt="The leanprompt audit page for the dated-chat example before the fix: one finding at app.ts line 11, where the system prompt starts with the current time; an estimate of 6.7 million tokens per 1,000 calls that the cache could have served; static score 46" src="docs/assets/readme-without.webp"> | <img width="420" alt="The leanprompt audit page for the same example after the fix: no open findings, 1 finding fixed, static score 100" src="docs/assets/readme-with.webp"> |

**[See what it found in 36 public apps](https://lmwarden.com/leanprompt/audits/)**: 225 problems, each with the commit it ran on and a diagram of the mistake (page checked 2026-11-30).

From your project root, then reload your coding agent and type `/leanprompt audit`:

```
npx leanprompt install
```

leanprompt is pre-release. It needs Node 20.19 or newer, shows every file it will write and asks before writing. Works with Claude Code, Codex, Cursor, OpenCode and any agent that reads `AGENTS.md` (`$leanprompt audit` in Codex). Other routes, including the Claude Code plugin: [docs/install.md](docs/install.md).

Your app calls an LLM on every request, and the bill grows with traffic. Somewhere a timestamp sits on the first line of the system prompt, so the provider cache never reuses what follows it. Or a cut-off answer is sent again unchanged, or the whole history is resent on every turn. Nothing errors, so nobody notices until the invoice. leanprompt reads your code, lists every LLM call, ranks where it loses tokens and time, and shows the diff for each fix. It works on the app your assistant is building, not on the assistant's own bill, and it is not a prompt-compression library. Built by the LM Warden Team.

The example above is [`examples/dated-chat`](examples/dated-chat/README.md), audited before and after one fix: the time moves from the top of the prompt to the newest message. Both pages show estimates from the code, not measurements; `/leanprompt measure` turns a fix into a before and after number.

## What we found in 36 public apps

We run leanprompt on popular public repositories and publish what it finds at **[lmwarden.com/leanprompt/audits](https://lmwarden.com/leanprompt/audits/)**. As of 2026-11-30 the page lists 36 audited apps and 225 problems: prompts the cache can never reuse, cut-off answers sent again, whole histories resent each turn, and a default model the provider has already shut down. The figures are estimates from reading the code, not measurements. We tell the maintainers first, and maintainers have already fixed findings upstream in several, for example:

- [HKUDS/LightRAG](https://lmwarden.com/leanprompt/audits/hkuds__lightrag/): merged all three of our pull requests on 2026-11-30 (Bedrock cache marks and metering, a retired-model warning, cached-token metering for the OpenAI Responses binding).
- [Abrechen2/sublarr](https://lmwarden.com/leanprompt/audits/abrechen2__sublarr/): fixed three reported points in release 1.22.0.
- [yihong0618/bilingual_book_maker](https://lmwarden.com/leanprompt/audits/yihong0618__bilingual_book_maker/): the retry of a cut-off batch was fixed in pull request #590, merged 2026-11-27.

## Commands

Type `/leanprompt` alone to see them in your assistant. `npx leanprompt --help` lists the terminal commands.

| | Commands |
|---|---|
| **Set up** | `npx leanprompt install` installs the skills · `npx leanprompt update` refreshes them · `/leanprompt init` writes `leanprompt.yaml`: your targets, priority, volume and prices |
| **Audit** | `/leanprompt audit` finds every LLM call and ranks where it loses tokens and time · `/leanprompt score` scores the app, measured or static |
| **Fix and prove** | `/leanprompt fix` checks each finding, shows a diff, applies it on your yes · `/leanprompt measure` proves it with a before and after |
| **Share** | `/leanprompt report` writes a local page in plain English · `/leanprompt lesson` drafts a lesson-learned issue, sending nothing · `npx leanprompt score --github` annotates a pull request ([docs/ci.md](docs/ci.md)) |

The usage logger that `measure` adds to your app installs with `npm i leanprompt`, or for Python `pip install --pre leanprompt-cli` (`--pre` because it is a pre-release); your assistant asks first.

No telemetry, no proxy, no hosted service, no account. It does not edit your code without asking.

## Why

Every call to an LLM resends the system prompt, the tool list and the history. Providers cache the part that did not change, but only if it really did not change, byte for byte, from the first token. Most apps break that without knowing: a timestamp on the first line, tools built from an unsorted dict, a client that never sends Anthropic's cache marks. Then they pay again for output: a retry after a truncation, one request per sample, a parse failure re-asked from scratch.

| What changed | Before | After |
|---|---|---|
| Replayed coding-agent sessions on Anthropic: did the client send cache marks? No marks: Codex and OpenCode sessions; 3 marks: a Claude Code session | no marks: 0 tokens from cache on 29 turns (E1) | 3 marks: 92% of prompt tokens from cache on one session (435,661 of 471,607) (E1) |
| Thinking toggled between turns vs kept the same, one session on a self-hosted vLLM (Qwen hybrid model) | toggled turns lost 47% of what they could have reused (E7) | turns with the same setting as the turn before lost nothing beyond the engine rule (E7) |
| Cache-aware replica routing (LM Warden, an engine setting, not a prompt rule); synthetic load, 8 concurrent agent sessions, one run per arm; at 24+ sessions (overload) the median got worse | median time to first byte 2.33 s; 44% of prompt tokens from cache (E10) | median time to first byte 0.48 s; 86% from cache; output tokens a minute +29% (E10) |

<!-- pending: eval/results (example apps before/after, measured; one row per app once real runs are committed) -->

And one that went the other way: moving the date to the end of the prompt cut correct date answers from 10/12 to 1/12 and did not help the cache (E6). leanprompt's rules keep meaning first. Every figure above is a row in [docs/evidence.md](docs/evidence.md), with its source and its limits.

## What's in the box

Seven skills, each a folder with a `SKILL.md`; the rule skills have one file per rule.

- [`leanprompt`](skills/leanprompt/SKILL.md): the entry point; routes each command to the skill below that does the work.
- [`llm-call-audit`](skills/llm-call-audit/SKILL.md): finds every LLM call, checks it against the rules, ranks the findings and writes the report.
- [`prefill-cache`](skills/prefill-cache/SKILL.md): prompts the provider's prefix cache can reuse (LP-PC-01 to LP-PC-12).
- [`generation-economy`](skills/generation-economy/SKILL.md): samples, budgets, timeouts, retries and batching that do not waste calls or output (LP-GE-01 to LP-GE-10), and a correctness rule for apps that meter their own spend (LP-GE-11).
- [`prompt-diet`](skills/prompt-diet/SKILL.md): dead weight in what each call sends, every trim with an answer check (LP-PD-01 to LP-PD-06).
- [`measure-loop`](skills/measure-loop/SKILL.md): measure, change one thing, measure again; the usage logger, the stable-head CI test, the score.
- [`lmwarden`](skills/lmwarden/SKILL.md): self-hosted engines (vLLM, SGLang, LM Warden): engine settings, replica routing, cache isolation (LP-LW-01 to LP-LW-03).

## Learn more

- [Install and update](docs/install.md): every assistant, project or global, the Claude Code plugin, Windows.
- [How it works](docs/how-it-works.md): the audit, the rules at a glance, and how to prove a fix.
- [The score and the badge](docs/score.md), [calibration](docs/calibration.md) and [leanprompt in CI](docs/ci.md).
- [Provider notes](docs/providers.md) and [self-hosting](docs/self-hosting.md), including LM Warden and its limits.
- [All docs](docs/README.md), including the [evidence table](docs/evidence.md) and the [changelog](docs/CHANGELOG.md).

## Contributing

Issues and pull requests are welcome. A new rule needs a "Verify" section and either a measured example or a dated provider-doc source; commits carry a DCO sign-off. See [CONTRIBUTING.md](.github/CONTRIBUTING.md), [GOVERNANCE.md](.github/GOVERNANCE.md) and [SECURITY.md](.github/SECURITY.md). If leanprompt helped you, or a rule misled you, share a lesson in general terms with the [Lesson learned form](https://github.com/Podwarden/leanprompt/issues/new?template=lesson-learned.yml); credit is optional ([THANKYOU.md](docs/THANKYOU.md)).

## License

Code (`cli/`, `eval/`, `examples/`, `python/`, `scripts/`) is under [Apache-2.0](LICENSE). The skills, provider and model tables, docs and this README are under [CC BY 4.0](LICENSE-DOCS). Copyright the LM Warden Team. "PodWarden" and "LM Warden" are trademarks of their owners; see [NOTICE](NOTICE).

## Related projects

- [kvsig](https://github.com/Podwarden/kvsig): the open spec for keyed conversation and prefix ids that the stable-head test and the measured score use.
- [LM Warden](https://github.com/Podwarden/lm-warden): self-hosted, cache-aware model serving on your own NVIDIA GPUs.

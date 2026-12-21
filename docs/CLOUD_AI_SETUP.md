# UJ AI cloud model setup

UJ AI can call hosted language models from its Node.js server; no personal computer or local Ollama host is required.

## Provider order

The default order is:

1. Gemini, when `GEMINI_API_KEY` is configured.
2. Groq, when `GROQ_API_KEY` is configured.
3. The small built-in local core for supported basic commands.

Set `UJ_AI_PROVIDER_ORDER` to override the order, for example `gemini,groq,local`.

## Server-side secrets

Add provider keys only in the hosting platform's private environment-variable/secret settings:

- `GEMINI_API_KEY`
- `GROQ_API_KEY`
- Optional `GROQ_MODEL` (defaults to `openai/gpt-oss-20b`)

Never put real API keys in GitHub source files, the browser app, screenshots, or chat messages. The account owner or a parent/guardian should manage provider accounts and keys where provider terms require adult supervision.

## Cost and privacy

Some providers publish limited free usage, but quotas, model availability, and eligibility can change. Confirm the provider's current limits before enabling it. Do not send passwords, payment details, private medical information, or other sensitive data to a free-tier model; provider data handling terms may allow prompts to be reviewed or used to improve services.

Groq documents an OpenAI-compatible endpoint at `https://api.groq.com/openai/v1` and lists `openai/gpt-oss-20b` as a supported model. See the official [Groq OpenAI compatibility guide](https://console.groq.com/docs/openai) and [supported models](https://console.groq.com/docs/models).

## Verification

A configured key only means the server can attempt that provider. Verify with an authenticated real chat request and inspect the server health endpoint. Automated tests use a mock provider and do not prove that a real provider key, quota, or live inference works.

This guide and provider adapter are committed to the feature branch only. Production environment variables and deployments are not changed by this guide.

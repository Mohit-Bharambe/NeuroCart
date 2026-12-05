# NeuroCart AI Shopping Assistant

## Provider configuration

The chat endpoint works without an external model. When no provider credentials are configured, NeuroCart uses deterministic matching against the product catalog.

For an OpenAI-compatible chat-completions provider, configure these backend environment variables:

| Variable | Required | Description |
| --- | --- | --- |
| `AI_API_KEY` | Yes, when using a model | Provider API key |
| `AI_MODEL` | Yes, when using a model | Exact model identifier supported by the provider |
| `AI_API_BASE_URL` | No | API root; defaults to `https://api.openai.com/v1` |
| `AI_TIMEOUT_MS` | No | Request timeout from 1000 to 60000 ms; defaults to 20000 |

The backend sends requests to `{AI_API_BASE_URL}/chat/completions`. The provider must accept the standard OpenAI-compatible `messages` request and return `choices[0].message.content` containing JSON with a `response` string and `productIds` array.

Never put provider keys in frontend environment variables or commit real credentials. Keep secrets in the hosting provider's backend environment settings.

## Chat API

`POST /api/ai/chat`

Request:

```json
{
  "message": "Show me running shoes under ₹2000",
  "history": [
    { "role": "user", "content": "I need running shoes" },
    { "role": "assistant", "content": "What is your budget?" }
  ]
}
```

- Message length is limited to 1000 characters.
- At most the latest 8 valid history messages are used.
- The frontend stores the latest 30 chat messages in browser local storage. The New Chat control starts a fresh conversation.
- Follow-up requests such as “show cheaper ones” are resolved against the latest user request.
- Greeting messages do not trigger an external model request.

## Catalog grounding and fallback

The model receives a bounded catalog snapshot and is instructed to recommend only catalog items. The backend independently validates every returned product ID against the catalog and filters products above an explicitly stated maximum budget. A model cannot add a product, price, or rating to the response.

If the provider is not configured, times out, returns an error, or produces invalid structured output, the endpoint falls back to deterministic catalog matching instead of failing the chat request. If the browser cannot reach the backend at all, the frontend retains a lightweight local catalog fallback.

Payment is not part of the AI workflow; checkout remains simulated.

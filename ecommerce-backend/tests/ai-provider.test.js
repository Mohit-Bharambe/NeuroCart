import test from 'node:test';
import assert from 'node:assert/strict';
import { getAIProviderConfig, requestAICompletion } from '../services/aiProvider.js';

test('AI provider stays disabled until both key and model are configured', () => {
  assert.equal(getAIProviderConfig({ AI_API_KEY: 'key' }), null);
  assert.equal(getAIProviderConfig({ AI_MODEL: 'model' }), null);
});

test('AI provider supports OpenAI-compatible endpoints and bounded timeouts', () => {
  const config = getAIProviderConfig({
    AI_API_KEY: ' key ',
    AI_MODEL: ' model ',
    AI_API_BASE_URL: 'https://example.test/v1///',
    AI_TIMEOUT_MS: '90000'
  });
  assert.deepEqual(config, {
    apiKey: 'key',
    model: 'model',
    baseUrl: 'https://example.test/v1',
    timeoutMs: 60000
  });
});

test('AI provider sends catalog and conversation context and parses structured output', async () => {
  let request;
  const result = await requestAICompletion({
    message: 'show cheaper shoes',
    history: [{ role: 'user', content: 'running shoes' }],
    catalog: [{
      id: 'shoe-1',
      name: 'Running Shoe',
      priceCents: 45000,
      keywords: ['running shoes'],
      rating: { stars: 4.5 }
    }],
    env: { AI_API_KEY: 'test-key', AI_MODEL: 'test-model', AI_API_BASE_URL: 'https://ai.test/v1' },
    fetchImpl: async (url, options) => {
      request = { url, options, body: JSON.parse(options.body) };
      return new Response(JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ response: 'A good match.', productIds: ['shoe-1'] }) } }]
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
  });

  assert.equal(request.url, 'https://ai.test/v1/chat/completions');
  assert.equal(request.options.headers.authorization, 'Bearer test-key');
  assert.equal(request.body.model, 'test-model');
  assert.equal(request.body.messages[1].content.includes('running shoes'), true);
  assert.deepEqual(result.productIds, ['shoe-1']);
});

test('AI provider rejects HTTP failures and malformed model responses', async () => {
  const args = {
    message: 'find shoes',
    history: [],
    catalog: [],
    env: { AI_API_KEY: 'key', AI_MODEL: 'model' }
  };
  await assert.rejects(
    requestAICompletion({ ...args, fetchImpl: async () => new Response('{}', { status: 503 }) }),
    /HTTP 503/
  );
  await assert.rejects(
    requestAICompletion({
      ...args,
      fetchImpl: async () => new Response(JSON.stringify({
        choices: [{ message: { content: 'not json' } }]
      }), { status: 200 })
    }),
    /not valid JSON/
  );
});

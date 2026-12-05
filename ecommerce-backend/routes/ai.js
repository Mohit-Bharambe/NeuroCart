import express from 'express';
import { Product } from '../models/Product.js';
import { requestAICompletion } from '../services/aiProvider.js';

const router = express.Router();
const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_MESSAGES = 8;
const MAX_CATALOG_ITEMS = 80;

const STOP_WORDS = new Set([
  'i', 'want', 'to', 'buy', 'show', 'me', 'find', 'looking', 'for', 'some',
  'a', 'an', 'the', 'please', 'can', 'you', 'recommend', 'recommendations',
  'product', 'products', 'under', 'below', 'within', 'less', 'than', 'rupees',
  'rs', 'inr', 'budget', 'of', 'my', 'best', 'top', 'good', 'cheaper',
  'more', 'options', 'option', 'ones', 'one', 'expensive', 'price', 'lower',
  'highest', 'rated'
]);

function normalize(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9\\s]/g, ' ').replace(/\\s+/g, ' ').trim();
}

// Normalize common plurals while preserving distinct words such as "ball" and "ballet".
function normalizeToken(token) {
  if (token.length > 4 && token.endsWith('ies')) return token.slice(0, -3) + 'y';
  if (token.length > 4 && /(ches|shes|xes|zes|sses)$/.test(token)) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1);
  return token;
}

function tokenize(value) {
  return normalize(value).split(' ').filter(Boolean).map(normalizeToken);
}

function extractMaxPriceCents(query) {
  const text = String(query || '').toLowerCase();
  const match = text.match(/(?:under|below|within|less than|budget(?: of)?|maximum(?: of)?|max(?:imum)?(?: of)?)\\s*(?:₹|rs\\.?|inr)?\\s*([\\d,]+)/)
    || text.match(/₹\\s*([\\d,]+)/);
  if (!match) return null;
  const rupees = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(rupees) && rupees > 0 ? Math.round(rupees * 100) : null;
}

function resolveContextQuery(message, history) {
  const followUp = /\\b(cheaper|more expensive|other options|alternatives|similar ones|those|these|them|show more|under that|within that)\\b/i.test(message);
  if (!followUp) return message;
  const previousUserMessage = [...history].reverse().find((item) => item.role === 'user' && item.content.trim());
  return previousUserMessage ? previousUserMessage.content + ' ' + message : message;
}

function rankProducts(products, query) {
  const terms = tokenize(query).filter((term) => term.length > 1 && !STOP_WORDS.has(term));
  const maxPriceCents = extractMaxPriceCents(query);
  const preferCheaper = /\\b(cheaper|less expensive|lower price)\\b/i.test(query);

  return products.map((product) => {
    const nameWords = new Set(tokenize(product.name));
    const keywordWords = new Set((product.keywords || []).flatMap(tokenize));
    const score = terms.reduce((total, term) => {
      if (nameWords.has(term)) return total + 5;
      if (keywordWords.has(term)) return total + 3;
      return total;
    }, 0);
    return { product, score };
  }).filter((item) => item.score > 0 && (maxPriceCents === null || item.product.priceCents <= maxPriceCents))
    .sort((a, b) => b.score - a.score || (preferCheaper ? a.product.priceCents - b.product.priceCents : 0))
    .slice(0, 4).map((item) => item.product);
}

function toPublicProduct(product) {
  return { id: product.id, name: product.name, image: product.image, price: product.priceCents / 100, priceCents: product.priceCents, rating: product.rating, keywords: product.keywords };
}

router.post('/chat', async (req, res, next) => {
  try {
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
    if (!message || message.length > MAX_MESSAGE_LENGTH) return res.status(400).json({ error: 'Message must be between 1 and ' + MAX_MESSAGE_LENGTH + ' characters' });
    const history = Array.isArray(req.body.history) ? req.body.history.slice(-MAX_HISTORY_MESSAGES).filter((item) => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string' && item.content.length <= MAX_MESSAGE_LENGTH).map((item) => ({ role: item.role, content: item.content })) : [];
    if (/^(hi|hello|hey|hii|good morning|good afternoon|good evening|how are you)[!.?,\\s]*$/i.test(message)) {
      return res.json({
        response: 'Hi! 👋 I can help you find products by category, budget, or product name. What are you shopping for?',
        products: []
      });
    }
    const catalog = await Product.findAll({ limit: MAX_CATALOG_ITEMS });
    const contextualMessage = resolveContextQuery(message, history);
    let providerUnavailable = false;
    let result;
    try {
      const providerResult = await requestAICompletion({
        message: contextualMessage,
        history,
        catalog
      });
      if (providerResult) {
        const maxPriceCents = extractMaxPriceCents(contextualMessage);
        const allowedProducts = catalog.filter((product) => maxPriceCents === null || product.priceCents <= maxPriceCents);
        const allowedIds = new Set(allowedProducts.map((product) => String(product.id)));
        const selectedIds = [...new Set(providerResult.productIds.map(String).filter((id) => allowedIds.has(id)))].slice(0, 3);
        result = {
          response: providerResult.response.slice(0, 1200),
          products: allowedProducts.filter((product) => selectedIds.includes(String(product.id))).map(toPublicProduct)
        };
      }
    } catch (providerError) {
      providerUnavailable = true;
      console.error('AI provider request failed:', providerError.message);
    }
    if (!result) {
      const matches = rankProducts(catalog, contextualMessage);
      const maxPriceCents = extractMaxPriceCents(contextualMessage);
      result = {
        response: providerUnavailable
          ? 'The AI model is temporarily unavailable, so I matched products directly from our catalog. ' + (matches.length
            ? 'Here are the closest matches for your request.'
            : 'I could not find a matching product. Try another category or budget.')
          : matches.length
            ? 'Here are a few products from our catalog that may match what you are looking for.'
            : maxPriceCents !== null
              ? 'I could not find a matching product within that budget. Try increasing your budget or changing the product category.'
              : 'I can help you explore our catalog. Tell me a product name, category, or a few keywords you have in mind.',
        products: matches.map(toPublicProduct)
      };
    }
    return res.json(result);
  } catch (error) { return next(error); }
});

export default router;

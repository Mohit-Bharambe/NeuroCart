import express from 'express';
import { Product } from '../models/Product.js';
import { requestAICompletion } from '../services/aiProvider.js';

const router = express.Router();
const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_MESSAGES = 8;

const STOP_WORDS = new Set([
  'i', 'want', 'to', 'buy', 'show', 'me', 'find', 'looking', 'for', 'some',
  'a', 'an', 'the', 'please', 'can', 'you', 'recommend', 'recommendations',
  'product', 'products', 'under', 'below', 'within', 'less', 'than', 'rupees',
  'rs', 'inr', 'budget', 'of', 'my', 'best', 'top', 'good', 'cheaper',
  'more', 'options', 'option', 'ones', 'one', 'expensive', 'price', 'lower',
  'highest', 'rated', 'most', 'only'
]);

function normalize(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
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
  const match = text.match(/(?:under|below|within|less than|budget(?: of)?|maximum(?: of)?|max(?:imum)?(?: of)?)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)/)
    || text.match(/₹\s*([\d,]+)/);
  if (!match) return null;
  const rupees = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(rupees) && rupees > 0 ? Math.round(rupees * 100) : null;
}

const FOLLOW_UP_INTENT = /\b(compare|comparison|cheaper|lower price|less expensive|budget friendly|more expensive|higher price|premium options|most expensive|highest price|show more|more options|similar|alternatives|other options|only (?:black|white|red|blue|green)|those|these|them|under that|within that)\b/i;

function isFollowUpMessage(message) {
  return FOLLOW_UP_INTENT.test(String(message || ''));
}

function findOriginalSearchQuery(history, currentMessage) {
  return [...history].reverse().find((item) =>
    item.role === 'user' && item.content.trim() && !isFollowUpMessage(item.content)
  )?.content || currentMessage;
}

function resolveContextQuery(message, history) {
  if (!isFollowUpMessage(message)) return message;
  const originalQuery = findOriginalSearchQuery(history, message);
  return originalQuery === message ? message : originalQuery + ' ' + message;
}

function rankProducts(products, query, options = {}) {
  const terms = tokenize(query).filter((term) => term.length > 1 && !STOP_WORDS.has(term));
  const maxPriceCents = extractMaxPriceCents(query);
  const preferCheaper = /\b(cheaper|less expensive|lower price)\b/i.test(query);
  const excludedIds = options.excludedIds || new Set();

  const phrase = terms.join(' ');
  return products.map((product) => {
    const normalizedName = normalize(product.name);
    const nameWords = new Set(tokenize(product.name));
    const keywordWords = new Set((product.keywords || []).flatMap(tokenize));
    const tokenScore = terms.reduce((total, term) => {
      if (nameWords.has(term)) return total + 5;
      if (keywordWords.has(term)) return total + 3;
      return total;
    }, 0);
    // A contiguous product-name phrase is stronger evidence than scattered token hits.
    const phraseScore = phrase && (' ' + normalizedName + ' ').includes(' ' + phrase + ' ') ? 8 : 0;
    const score = tokenScore + phraseScore;
    return { product, score };
  }).filter((item) => item.score > 0
    && !excludedIds.has(String(item.product.id))
    && (maxPriceCents === null || item.product.priceCents <= maxPriceCents)
    && (!options.pricePredicate || options.pricePredicate(item.product.priceCents)))
    .sort((a, b) => b.score - a.score || (options.sortPrice === 'asc' || preferCheaper
      ? a.product.priceCents - b.product.priceCents
      : options.sortPrice === 'desc' ? b.product.priceCents - a.product.priceCents : 0))
    .slice(0, options.limit || 4).map((item) => item.product);
}

function resolveFollowUp(catalog, message, history, previousProducts) {
  if (!Array.isArray(previousProducts) || previousProducts.length === 0) return null;
  const intent = /\b(compare|comparison)\b/i.test(message) ? 'compare'
    : /\bonly (black|white|red|blue|green)\b/i.test(message) ? 'color'
      : /\b(most expensive|highest price)\b/i.test(message) ? 'most-expensive'
        : /\b(cheaper|lower price|less expensive|budget friendly)\b/i.test(message) ? 'cheaper'
          : /\b(more expensive|higher price|premium options)\b/i.test(message) ? 'expensive'
            : /\b(show more|more options|similar|alternatives|other options)\b/i.test(message) ? 'more'
              : null;
  if (!intent) return null;

  const previousIds = new Set(previousProducts.map((product) => String(product.id)));
  const previousCatalogProducts = catalog.filter((product) => previousIds.has(String(product.id)));
  if (!previousCatalogProducts.length) return null;

  if (intent === 'compare') {
    const compared = previousCatalogProducts.slice(0, 2);
    const describe = (product) => {
      const rating = product.rating?.stars ? product.rating.stars + '/5 (' + (product.rating.count || 0) + ' ratings)' : 'rating unavailable';
      return product.name + ' costs ₹' + (product.priceCents / 100).toLocaleString('en-IN') + ' and is rated ' + rating;
    };
    const response = compared.length === 2
      ? 'Comparison: ' + describe(compared[0]) + '; ' + describe(compared[1]) + '. Compare price and customer ratings, then open either product for full details.'
      : 'I need at least two previous recommendations to compare. Find a few products first.';
    return { response, products: compared.map(toPublicProduct) };
  }

  if (intent === 'color') {
    const color = message.match(/\b(black|white|red|blue|green)\b/i)?.[1]?.toLowerCase();
    const matches = previousCatalogProducts.filter((product) =>
      tokenize(product.name + ' ' + (product.keywords || []).join(' ')).includes(color)
    );
    return {
      response: matches.length ? 'Here are the ' + color + ' options from the products we just discussed.' : 'I could not find that color among the products we just discussed.',
      products: matches.map(toPublicProduct)
    };
  }

  const originalQuery = findOriginalSearchQuery(history, message);
  if (!originalQuery) return null;
  if (intent === 'most-expensive') {
    const matches = rankProducts(catalog, originalQuery, { sortPrice: 'desc', limit: 1 });
    return {
      response: matches.length ? 'This is the highest-priced matching product in our catalog.' : 'I could not find a matching product to rank by price.',
      products: matches.map(toPublicProduct)
    };
  }
  const lowestPreviousPrice = Math.min(...previousCatalogProducts.map((product) => product.priceCents));
  const highestPreviousPrice = Math.max(...previousCatalogProducts.map((product) => product.priceCents));
  const pricePredicate = intent === 'cheaper'
    ? (price) => price < lowestPreviousPrice
    : intent === 'expensive'
      ? (price) => price > highestPreviousPrice
      : null;
  const matches = rankProducts(catalog, originalQuery, {
    excludedIds: previousIds,
    pricePredicate,
    sortPrice: 'asc',
    limit: 3
  });
  const response = matches.length
    ? intent === 'cheaper'
      ? 'Here are lower-priced alternatives from the catalog, excluding the products I showed earlier.'
      : intent === 'expensive'
        ? 'Here are higher-priced alternatives from the catalog, excluding the products I showed earlier.'
        : 'Here are more matching catalog options, excluding the products I showed earlier.'
    : intent === 'cheaper'
      ? 'I could not find a cheaper matching alternative in the catalog.'
      : intent === 'expensive'
        ? 'I could not find a more expensive matching alternative in the catalog.'
        : 'I could not find additional matching products in the catalog.';
  return { response, products: matches.map(toPublicProduct) };
}

function toPublicProduct(product) {
  return { id: product.id, name: product.name, image: product.image, price: product.priceCents / 100, priceCents: product.priceCents, rating: product.rating, keywords: product.keywords, category: product.keywords?.[0] || 'General' };
}

router.post('/chat', async (req, res, next) => {
  try {
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
    if (!message || message.length > MAX_MESSAGE_LENGTH) return res.status(400).json({ error: 'Message must be between 1 and ' + MAX_MESSAGE_LENGTH + ' characters' });
    const history = Array.isArray(req.body.history) ? req.body.history.slice(-MAX_HISTORY_MESSAGES).filter((item) => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string' && item.content.length <= MAX_MESSAGE_LENGTH).map((item) => ({ role: item.role, content: item.content })) : [];
    if (/^(hi|hello|hey|hii|good morning|good afternoon|good evening|how are you)[!.?,\s]*$/i.test(message)) {
      return res.json({
        response: 'Hi! 👋 I can help you find products by category, budget, or product name. What are you shopping for?',
        products: []
      });
    }
    const catalog = await Product.findAll();
    const previousProducts = Array.isArray(req.body.previousProducts)
      ? req.body.previousProducts.filter((product) => product && (typeof product.id === 'string' || typeof product.id === 'number')).slice(0, 4)
      : [];
    const followUpResult = resolveFollowUp(catalog, message, history, previousProducts);
    if (followUpResult) return res.json(followUpResult);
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

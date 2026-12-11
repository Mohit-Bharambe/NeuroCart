import express from 'express';
import { Product } from '../models/Product.js';
import { requestAICompletion } from '../services/aiProvider.js';
import {
  recommendFromCatalog,
  parseMaxPrice,
  classifyFollowUp,
} from '../../shared/catalogMatching.js';

const router = express.Router();
const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_MESSAGES = 8;

function extractMaxPriceCents(query) {
  const maxPrice = parseMaxPrice(query);
  return maxPrice !== null ? Math.round(maxPrice * 100) : null;
}

function toPublicProduct(product) {
  return {
    id: product.id,
    name: product.name,
    image: product.image,
    price: product.priceCents / 100,
    priceCents: product.priceCents,
    rating: product.rating,
    keywords: product.keywords,
  };
}

function buildFallbackResponse(recommendation, message, providerUnavailable, maxPriceCents) {
  const { products, followUp, maxPrice } = recommendation;
  const hasBudget = maxPriceCents !== null || maxPrice !== null;

  if (providerUnavailable) {
    if (products.length) {
      return 'The AI model is temporarily unavailable, so I matched products directly from our catalog. Here are the closest matches for your request.';
    }
    return hasBudget
      ? 'The AI model is temporarily unavailable, and I could not find a matching product within that budget. Try increasing your budget or changing the product category.'
      : 'The AI model is temporarily unavailable, so I matched products directly from our catalog. I could not find a matching product. Try another product name or category.';
  }

  if (followUp === 'compare') {
    if (products.length === 2) {
      return `Here is a quick comparison: ${products[0].name} costs ₹${products[0].price}, while ${products[1].name} costs ₹${products[1].price}.`;
    }
    return 'I need at least two previous recommendations to compare. Ask me to find a few products first.';
  }

  if (followUp === 'cheaper') {
    if (products.length) {
      return 'Here are options priced below the recommendations above.';
    }
    return 'I could not find a lower-priced alternative to those recommendations.';
  }

  if (followUp === 'expensive') {
    if (products.length) {
      return 'Here are options priced above the recommendations above.';
    }
    return 'I could not find a higher-priced alternative to those recommendations.';
  }

  if (followUp === 'more') {
    if (products.length) {
      return 'Here are more matching products without repeating earlier recommendations.';
    }
    return 'There are no more matching products to show right now.';
  }

  if (followUp === 'filter') {
    if (products.length) {
      return `Here are the ${products.length} product${products.length === 1 ? '' : 's'} matching your color filter.`;
    }
    return 'I could not find any products matching that color.';
  }

  const mostExpensive = /\b(most expensive|highest priced)\b/i.test(message);
  if (mostExpensive && products.length) {
    return `Here are the most expensive products matching your request.`;
  }

  if (products.length) {
    return `I found ${products.length} catalog match${products.length === 1 ? '' : 'es'} for “${message}”.`;
  }

  if (hasBudget) {
    return 'I could not find a matching product within that budget. Try increasing your budget or changing the product category.';
  }

  return 'I can help you explore our catalog. Tell me a product name, category, or a few keywords you have in mind.';
}

router.post('/chat', async (req, res, next) => {
  try {
    const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
    if (!message || message.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({ error: 'Message must be between 1 and ' + MAX_MESSAGE_LENGTH + ' characters' });
    }
    const history = Array.isArray(req.body.history)
      ? req.body.history.slice(-MAX_HISTORY_MESSAGES).filter(
          (item) => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string' && item.content.length <= MAX_MESSAGE_LENGTH
        )
      : [];

    // Fixed: \s matches whitespace. The previous \\s matched a literal backslash + 's'.
    if (/^(hi|hello|hey|hii|good morning|good afternoon|good evening|how are you)[!.?,\s]*$/i.test(message)) {
      return res.json({
        response: 'Hi! 👋 I can help you find products by category, budget, or product name. What are you shopping for?',
        products: [],
      });
    }

    const catalog = await Product.findAll(); // All products - no arbitrary 80-item cap
    const maxPriceCents = extractMaxPriceCents(message);
    let providerUnavailable = false;
    let result;

    try {
      const providerResult = await requestAICompletion({ message, history, catalog });
      if (providerResult) {
        const allowedProducts = catalog.filter((product) => maxPriceCents === null || product.priceCents <= maxPriceCents);
        const allowedIds = new Set(allowedProducts.map((product) => String(product.id)));
        const selectedIds = [
          ...new Set(providerResult.productIds.map(String).filter((id) => allowedIds.has(id))),
        ].slice(0, 3);
        result = {
          response: providerResult.response.slice(0, 1200),
          products: allowedProducts
            .filter((product) => selectedIds.includes(String(product.id)))
            .map(toPublicProduct),
        };
      }
    } catch (providerError) {
      providerUnavailable = true;
      console.error('AI provider request failed:', providerError.message);
    }

    if (!result) {
      // Deterministic catalog fallback using the same matching logic as the frontend
      // (shared/catalogMatching.js), so backend and frontend behavior is consistent.
      const recommendation = recommendFromCatalog(catalog, message, {
        history,
        limit: 4,
      });

      result = {
        response: buildFallbackResponse(recommendation, message, providerUnavailable, maxPriceCents),
        products: recommendation.products.map(toPublicProduct),
      };
    }

    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

export default router;

import { api } from '../services/api';

// Deterministic catalog matching used when the AI endpoint/provider is unavailable.
const STOP_WORDS = new Set([
  'i', 'want', 'to', 'buy', 'show', 'me', 'find', 'looking', 'for', 'some',
  'a', 'an', 'the', 'please', 'can', 'you', 'recommend', 'recommendations',
  'product', 'products', 'under', 'below', 'within', 'less', 'than', 'rupees',
  'rs', 'inr', 'budget', 'of', 'my', 'best', 'top', 'good'
]);

function normalizeSearchText(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function parseQuery(text) {
  const query = normalizeSearchText(text);
  const priceMatch = String(text || '').toLowerCase().match(
    /(?:under|below|within|less than|budget(?: of)?|maximum(?: of)?|max(?:imum)?(?: of)?)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)/i
  ) || String(text || '').match(/₹\s*([\d,]+)/);
  const maxPrice = priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : null;
  const terms = query.split(' ').filter((term) => term.length > 1 && !STOP_WORDS.has(term));
  return { terms, maxPrice: Number.isFinite(maxPrice) && maxPrice > 0 ? maxPrice : null };
}

function scoreCatalogProduct(product, terms) {
  const nameWords = normalizeSearchText(product.name).split(' ').filter(Boolean);
  const keywords = Array.isArray(product.keywords) ? product.keywords : [];
  const keywordWords = keywords
    .flatMap((keyword) => normalizeSearchText(keyword).split(' '))
    .filter(Boolean);

  // Match complete words (or a query prefix such as "sock" -> "socks").
  // Avoid reverse-prefix and substring matches: they create unrelated results
  // such as "shorts" or generic clothing items for a "socks" query.
  return terms.reduce((score, term) => {
    if (nameWords.some((word) => word === term || word.startsWith(term))) {
      return score + 5;
    }
    if (keywordWords.some((word) => word === term || word.startsWith(term))) {
      return score + 3;
    }
    return score;
  }, 0);
}

export const simulateAIRecommendation = async (query, userContext = {}) => {
  const normalizedQuery = String(query || '').trim().toLowerCase();
  const isGreeting = /^(hi|hello|hey|hii|good morning|good afternoon|good evening|how are you)[!.?,\s]*$/i.test(normalizedQuery);
  if (isGreeting) {
    return {
      response: 'Hi! 👋 I can help you find products by category, budget, or product name. For example, try “Show me sports products under ₹2000”. What are you shopping for?',
      products: [],
      filtersApplied: { greeting: true }
    };
  }

  const products = await api.getProducts();
  const intent = parseQuery(query);
  const ranked = products
    .map((product) => ({ product, score: scoreCatalogProduct(product, intent.terms) }))
    .filter(({ product, score }) => score > 0 && (intent.maxPrice === null || product.price <= intent.maxPrice))
    .sort((a, b) => {
      const scoreDifference = b.score - a.score;
      if (scoreDifference !== 0) return scoreDifference;
      if (/\b(best|top|highest rated)\b/i.test(query)) return (b.product.rating || 0) - (a.product.rating || 0);
      return a.product.price - b.product.price;
    })
    .slice(0, 3)
    .map(({ product }) => product);

  let response;
  if (ranked.length) {
    response = `I found ${ranked.length} catalog match${ranked.length === 1 ? '' : 'es'} for “${query}”. Here are the closest options.`;
  } else if (intent.maxPrice !== null) {
    response = `I couldn't find a matching product under ₹${intent.maxPrice.toLocaleString('en-IN')}. Try a higher budget or another product name.`;
  } else {
    response = 'I could not find an exact match in the catalog. Try a product name such as socks, shirts, basketball, or toaster.';
  }

  return {
    response,
    products: ranked,
    filtersApplied: { maxPrice: intent.maxPrice, terms: intent.terms }
  };
};

// Generates dynamic homepage recommendations based on user actions
export const getDynamicRecommendations = async (userActions = [], currentCart = [], catalog = null) => {
    const products = Array.isArray(catalog) ? catalog : await api.getProducts();
    const categoriesInteracted = new Set();
    
    userActions.forEach(action => {
        const p = products.find(prod => prod.name === action.item);
        if (p) categoriesInteracted.add(p.category);
    });
    
    currentCart.forEach(item => categoriesInteracted.add(item.category));
    
    if (categoriesInteracted.size === 0) return products.slice(0, 4); // Default trending

    // Recommend products in the categories they interacted with but aren't in their cart
    const cartIds = new Set(currentCart.map(i => i.id));
    const recommendations = products.filter(p => 
        categoriesInteracted.has(p.category) && !cartIds.has(p.id)
    );

    return recommendations.slice(0, 4);
};


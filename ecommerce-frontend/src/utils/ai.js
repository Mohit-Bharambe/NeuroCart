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

// Normalize common English plurals without broad prefix/substring matching.
// Examples: socks -> sock, balls -> ball, shoes -> shoe, classes -> class.
// Words such as "ballet" remain unchanged.
function normalizeToken(token) {
  if (token.length > 4 && token.endsWith('ies')) return token.slice(0, -3) + 'y';
  if (token.length > 4 && /(ches|shes|xes|zes|sses)$/.test(token)) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1);
  return token;
}

function parseQuery(text) {
  const query = normalizeSearchText(text);
  const priceMatch = String(text || '').toLowerCase().match(
    /(?:under|below|within|less than|budget(?: of)?|maximum(?: of)?|max(?:imum)?(?: of)?)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)/i
  ) || String(text || '').match(/₹\s*([\d,]+)/);
  const maxPrice = priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : null;
  const terms = query.split(' ').filter((term) => term.length > 1 && !STOP_WORDS.has(term)).map(normalizeToken);
  return { terms, maxPrice: Number.isFinite(maxPrice) && maxPrice > 0 ? maxPrice : null };
}

function scoreCatalogProduct(product, terms) {
  const nameWords = normalizeSearchText(product.name).split(' ').filter(Boolean).map(normalizeToken);
  const keywords = Array.isArray(product.keywords) ? product.keywords : [];
  const keywordWords = keywords
    .flatMap((keyword) => normalizeSearchText(keyword).split(' '))
    .filter(Boolean)
    .map(normalizeToken);
  const categoryWords = normalizeSearchText(product.category).split(' ').filter(Boolean).map(normalizeToken);

  // Exact normalized tokens prevent collisions such as "ball" and "ballet".
  return terms.reduce((score, term) => {
    if (nameWords.includes(term)) return score + 5;
    if (keywordWords.includes(term)) return score + 3;
    if (categoryWords.includes(term)) return score + 2;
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
  const previousProducts = Array.isArray(userContext.previousProducts) ? userContext.previousProducts : [];
  const previousIds = new Set(previousProducts.map((product) => product.id));
  const previousCategory = previousProducts[0]?.category;
  const lowerQuery = normalizeSearchText(query);

  if (previousProducts.length && /\b(compare|comparison)\b/.test(lowerQuery)) {
    const compared = previousProducts.slice(0, 2);
    return {
      response: compared.length === 2
        ? `Here is a quick comparison: ${compared[0].name} costs ₹${compared[0].price}, while ${compared[1].name} costs ₹${compared[1].price}. You can open either product for its full details.`
        : 'I need at least two previous recommendations to compare. Ask me to find a few products first.',
      products: compared,
      filtersApplied: { followUp: 'compare' }
    };
  }

  if (previousProducts.length && /\b(cheaper|lower price|less expensive|budget friendly)\b/.test(lowerQuery)) {
    const previousFloor = Math.min(...previousProducts.map((product) => Number(product.price) || Infinity));
    const cheaper = products
      .filter((product) => !previousIds.has(product.id)
        && (!previousCategory || product.category === previousCategory)
        && Number(product.price) < previousFloor)
      .sort((a, b) => a.price - b.price)
      .slice(0, 3);
    return {
      response: cheaper.length
        ? `Here are some lower-priced ${previousCategory || 'catalog'} options compared with the products above.`
        : 'I could not find a lower-priced alternative in the same category. Try another budget or category.',
      products: cheaper,
      filtersApplied: { followUp: 'cheaper', belowPrice: Number.isFinite(previousFloor) ? previousFloor : null }
    };
  }

  if (previousProducts.length && /\b(more expensive|higher price|premium options)\b/.test(lowerQuery)) {
    const previousCeiling = Math.max(...previousProducts.map((product) => Number(product.price) || 0));
    const expensive = products
      .filter((product) => !previousIds.has(product.id)
        && (!previousCategory || product.category === previousCategory)
        && Number(product.price) > previousCeiling)
      .sort((a, b) => a.price - b.price)
      .slice(0, 3);
    return {
      response: expensive.length
        ? 'Here are higher-priced alternatives in the same category.'
        : 'I could not find a higher-priced alternative in the same category.',
      products: expensive,
      filtersApplied: { followUp: 'expensive', abovePrice: previousCeiling }
    };
  }

  if (previousProducts.length && /\b(similar|like these|like that|more like this|show more|more options)\b/.test(lowerQuery)) {
    const similar = products
      .filter((product) => !previousIds.has(product.id)
        && (!previousCategory || product.category === previousCategory))
      .sort((a, b) => (b.rating?.stars || b.rating || 0) - (a.rating?.stars || a.rating || 0))
      .slice(0, 3);
    return {
      response: similar.length
        ? `Here are more options in the same category: ${previousCategory || 'your previous search'}.`
        : 'I could not find more products in that category right now.',
      products: similar,
      filtersApplied: { followUp: 'similar', category: previousCategory || null }
    };
  }

  const intent = parseQuery(query);
  if (intent.terms.length === 0) {
    return {
      response: 'I can help with that! Tell me a product name or category (for example, electronics, clothing, or home appliances), and optionally your budget.',
      products: [],
      filtersApplied: { needsClarification: true, maxPrice: intent.maxPrice }
    };
  }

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


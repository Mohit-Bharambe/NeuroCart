const STOP_WORDS = new Set([
  'a', 'am', 'an', 'and', 'are', 'buy', 'can', 'could', 'find', 'for', 'get', 'give', 'help', 'i', 'im', 'in', 'looking', 'me', 'need', 'of',
  'one', 'ones', 'please', 'product', 'products', 'recommend', 'recommendations', 'show',
  'some', 'that', 'the', 'these', 'this', 'those', 'to', 'want', 'what', 'with', 'you',
  'your', 'more', 'options', 'other', 'alternatives', 'similar', 'like', 'cheaper', 'search', 'searching', 'shopping',
  'cheap', 'expensive', 'costly', 'lower', 'higher', 'price', 'priced', 'under', 'below',
  'within', 'less', 'than', 'budget', 'maximum', 'max', 'rupees', 'rupee', 'rs', 'inr',
  'only', 'compare', 'comparison', 'alternatives', 'again', 'further', 'ones', 'most',
  'best', 'top', 'highest', 'rated'
]);

const COLOR_WORDS = new Set([
  'black', 'white', 'gray', 'grey', 'red', 'blue', 'green', 'pink', 'brown', 'beige',
  'teal', 'silver', 'gold', 'purple', 'yellow', 'orange'
]);

const FOLLOW_UPS = {
  cheaper: /\b(cheaper|less expensive|lower price|budget friendly)\b/i,
  expensive: /\b(more expensive|higher priced|costlier|most expensive)\b/i,
  more: /\b(show more|more options|other options|any other|alternatives|similar|like these|like that)\b/i,
  compare: /\b(compare|comparison)\b/i
};
const COLOR_FILTER = /\b(?:only\s+)?(?:black|white|gray|grey|red|blue|green|pink|brown|beige|teal|silver|gold|purple|yellow|orange)\s+(?:ones|products|options)\b/i;

export function normalizeText(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function normalizeToken(value) {
  const token = normalizeText(value);
  if (token === 'mens') return 'men';
  if (token === 'womens') return 'women';
  if (token.length > 4 && token.endsWith('ies')) return token.slice(0, -3) + 'y';
  if (token.length > 4 && /(ches|shes|xes|zes|sses)$/.test(token)) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1);
  return token;
}

function tokenize(value) {
  return normalizeText(value).split(' ').filter(Boolean).map(normalizeToken).filter((token) => token !== 's');
}

export function parseMaxPrice(query) {
  const text = String(query || '').toLowerCase();
  const match = text.match(/(?:under|below|within|less than|budget(?: of)?|maximum(?: of)?|max(?:imum)?(?: of)?)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)/i)
    || text.match(/₹\s*([\d,]+)/i)
    || text.match(/\b(?:rs\.?|inr)\s*([\d,]+)/i);
  if (!match) return null;
  const value = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function classifyFollowUp(message) {
  const text = String(message || '');
  if (FOLLOW_UPS.compare.test(text)) return 'compare';
  if (FOLLOW_UPS.cheaper.test(text)) return 'cheaper';
  if (FOLLOW_UPS.expensive.test(text)) return 'expensive';
  if (FOLLOW_UPS.more.test(text) || /\bshow(?:\s+me)?\s+more\b/i.test(text)) return 'more';
  if (COLOR_FILTER.test(text)) return 'filter';
  return null;
}

function productTokens(product) {
  const keywords = Array.isArray(product.keywords) ? product.keywords : [];
  return {
    name: tokenize(product.name),
    metadata: tokenize([...keywords, product.category || ''].join(' ')),
    all: tokenize([product.name, ...keywords, product.category || ''].join(' '))
  };
}

function queryTerms(query) {
  return tokenize(query).filter((term) => !STOP_WORDS.has(term) && !/^\d+$/.test(term));
}

function hasTerm(productWordSet, term) {
  if (productWordSet.has(term)) return true;
  // "Ball" is a useful shorthand for the catalog's basketball item. Keep the
  // match token-aware so it cannot match "ballet".
  return term === 'ball' && productWordSet.has('basketball');
}

function scoreProduct(product, terms) {
  const words = productTokens(product);
  const all = new Set(words.all);
  const name = new Set(words.name);
  const metadata = new Set(words.metadata);
  const colors = terms.filter((term) => COLOR_WORDS.has(term));
  const gender = terms.filter((term) => term === 'men' || term === 'women');
  const regular = terms.filter((term) => !COLOR_WORDS.has(term) && term !== 'men' && term !== 'women');

  if (colors.some((color) => !hasTerm(all, color))) return 0;
  if (gender.some((term) => !hasTerm(all, term))) return 0;
  if (regular.length && !regular.every((term) => hasTerm(all, term))) return 0;

  return terms.reduce((score, term) => {
    if (hasTerm(name, term)) return score + 5;
    if (hasTerm(metadata, term)) return score + 3;
    return score + 1;
  }, 0);
}

function idOf(product) {
  return String(product.id);
}

export function recommendFromCatalog(products, message, options = {}) {
  const catalog = Array.isArray(products) ? products : [];
  const history = Array.isArray(options.history) ? options.history : [];
  const suppliedPrevious = Array.isArray(options.previousProducts) ? options.previousProducts : [];
  const latestAssistant = [...history].reverse().find((item) => item?.role === 'assistant' && Array.isArray(item.productIds));
  const catalogById = new Map(catalog.map((product) => [idOf(product), product]));
  const previousProducts = suppliedPrevious.length
    ? suppliedPrevious.filter((product) => catalogById.has(idOf(product))).map((product) => catalogById.get(idOf(product)))
    : (latestAssistant?.productIds || []).map(String).map((id) => catalogById.get(id)).filter(Boolean);
  const priorRecommendedIds = new Set(history
    .filter((item) => item?.role === 'assistant' && Array.isArray(item.productIds))
    .flatMap((item) => item.productIds.map(String)));

  const intent = classifyFollowUp(message);
  if (intent === 'compare') {
    return { products: previousProducts.slice(0, 2), followUp: intent, maxPrice: null };
  }

  const priorUserQueries = history.filter((item) => item?.role === 'user' && typeof item.content === 'string');
  const baseQuery = [...priorUserQueries].reverse().find((item) => !classifyFollowUp(item.content))?.content || '';
  const effectiveQuery = intent ? `${baseQuery} ${message}`.trim() : message;
  const mostExpensive = !intent && /\b(most expensive|highest priced)\b/i.test(message);
  const terms = queryTerms(effectiveQuery);
  const maxPrice = parseMaxPrice(effectiveQuery);
  const prices = previousProducts.map((product) => Number(product.priceCents ?? Number(product.price) * 100)).filter(Number.isFinite);
  const priceBoundary = prices.length ? (intent === 'expensive' ? Math.max(...prices) : Math.min(...prices)) : null;

  let candidates = catalog.map((product) => ({ product, score: scoreProduct(product, terms) }))
    .filter(({ score }) => score > 0);

  if (maxPrice !== null) candidates = candidates.filter(({ product }) => Number(product.priceCents ?? Number(product.price) * 100) <= maxPrice * 100);
  if (intent === 'cheaper' && priceBoundary !== null) {
    candidates = candidates.filter(({ product }) => Number(product.priceCents ?? Number(product.price) * 100) < priceBoundary);
  } else if (intent === 'expensive' && priceBoundary !== null) {
    candidates = candidates.filter(({ product }) => Number(product.priceCents ?? Number(product.price) * 100) > priceBoundary);
  } else if (intent === 'more') {
    candidates = candidates.filter(({ product }) => !priorRecommendedIds.has(idOf(product)));
  }

  candidates.sort((a, b) => {
    if (intent === 'cheaper') return Number(a.product.priceCents ?? a.product.price * 100) - Number(b.product.priceCents ?? b.product.price * 100);
    if (intent === 'expensive') return Number(b.product.priceCents ?? b.product.price * 100) - Number(a.product.priceCents ?? a.product.price * 100);
    if (mostExpensive) return Number(b.product.priceCents ?? b.product.price * 100) - Number(a.product.priceCents ?? a.product.price * 100);
    return b.score - a.score || Number(a.product.priceCents ?? a.product.price * 100) - Number(b.product.priceCents ?? b.product.price * 100);
  });

  return { products: candidates.slice(0, options.limit || 3).map(({ product }) => product), followUp: intent, maxPrice, terms };
}

export function searchCatalog(products, query) {
  const catalog = Array.isArray(products) ? products : [];
  const terms = queryTerms(query);
  if (terms.length === 0) return catalog;

  return catalog
    .map((product) => ({ product, score: scoreProduct(product, terms) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score ||
      Number(a.product.priceCents ?? Number(a.product.price) * 100) - Number(b.product.priceCents ?? Number(b.product.price) * 100))
    .map(({ product }) => product);
}

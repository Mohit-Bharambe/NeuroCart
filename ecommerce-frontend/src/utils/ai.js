import { api } from '../services/api';
import { recommendFromCatalog } from '../../../shared/catalogMatching.js';

export const simulateAIRecommendation = async (query, userContext = {}) => {
  const products = await api.getProducts();
  const recommendation = recommendFromCatalog(products, query, {
    history: userContext.history,
    previousProducts: userContext.previousProducts,
    limit: 3
  });
  let response;

  if (recommendation.followUp === 'compare') {
    response = recommendation.products.length === 2
      ? `Here is a quick comparison: ${recommendation.products[0].name} costs ₹${recommendation.products[0].price}, while ${recommendation.products[1].name} costs ₹${recommendation.products[1].price}.`
      : 'I need at least two previous recommendations to compare. Ask me to find a few products first.';
  } else if (recommendation.products.length) {
    response = recommendation.followUp === 'cheaper'
      ? 'Here are options priced below the recommendations above.'
      : recommendation.followUp === 'expensive'
        ? 'Here are options priced above the recommendations above.'
        : recommendation.followUp === 'more'
          ? 'Here are more matching products without repeating earlier recommendations.'
          : `I found ${recommendation.products.length} catalog match${recommendation.products.length === 1 ? '' : 'es'} for “${query}”.`;
  } else if (recommendation.followUp === 'cheaper') {
    response = 'I could not find a lower-priced alternative to those recommendations.';
  } else if (recommendation.followUp === 'expensive') {
    response = 'I could not find a higher-priced alternative to those recommendations.';
  } else if (recommendation.followUp === 'more') {
    response = 'There are no more matching products to show right now.';
  } else if (recommendation.maxPrice !== null) {
    response = `I couldn't find a matching product under ₹${recommendation.maxPrice.toLocaleString('en-IN')}. Try a higher budget or another product name.`;
  } else {
    response = 'I could not find a matching product. Try a product name or category from our catalog.';
  }

  return {
    response,
    products: recommendation.products,
    filtersApplied: {
      followUp: recommendation.followUp,
      maxPrice: recommendation.maxPrice,
      terms: recommendation.terms
    }
  };
};

// Generates dynamic homepage recommendations based on user actions.
export const getDynamicRecommendations = async (userActions = [], currentCart = [], catalog = null) => {
  const products = Array.isArray(catalog) ? catalog : await api.getProducts();
  const categoriesInteracted = new Set();

  userActions.forEach((action) => {
    const product = products.find((item) => item.name === action.item);
    if (product) categoriesInteracted.add(product.category);
  });

  currentCart.forEach((item) => categoriesInteracted.add(item.category));
  if (categoriesInteracted.size === 0) return products.slice(0, 4);

  const cartIds = new Set(currentCart.map((item) => String(item.id)));
  return products.filter((product) => categoriesInteracted.has(product.category) && !cartIds.has(String(product.id))).slice(0, 4);
};

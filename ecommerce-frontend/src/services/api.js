import axios from 'axios';

export const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://neurocart-backend.onrender.com';
axios.defaults.baseURL = BASE_URL;

axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const api = {
  chatWithAI: async (message, history = [], previousProducts = []) => {
    const response = await axios.post('/api/ai/chat', { message, history, previousProducts: previousProducts.map(({ id }) => ({ id })) });
    return { ...response.data, products: (response.data.products || []).map(product => ({ ...product, image: product.image?.startsWith('http') ? product.image : `${BASE_URL}/${product.image}` })) };
  },

  getProducts: async () => {
    const response = await axios.get('/api/products');
    return response.data.map(p => ({
      ...p,
      image: `${BASE_URL}/${p.image}`,
      price: p.priceCents ? p.priceCents / 100 : p.price,
      category: p.keywords && p.keywords.length > 0 ? p.keywords[0] : 'General',
      rating: p.rating ? p.rating.stars : 4.0,
      reviews: p.rating ? p.rating.count : 0,
      features: ['Quality product'],
      description: 'A product from our catalog.'
    }));
  },

  getProductById: async (id) => {
    const products = await api.getProducts();
    const product = products.find(p => p.id === id || p.id === parseInt(id));
    if (!product) throw new Error('Product not found');
    return product;
  },

  searchProducts: async (query, filters = {}) => {
    let url = '/api/products';
    if (query) url += `?search=${encodeURIComponent(query)}`;

    const response = await axios.get(url);
    let results = response.data.map(p => ({
      ...p,
      image: `${BASE_URL}/${p.image}`,
      price: p.priceCents ? p.priceCents / 100 : p.price,
      category: p.keywords && p.keywords.length > 0
        ? p.keywords[0].charAt(0).toUpperCase() + p.keywords[0].slice(1)
        : 'General',
      rating: p.rating ? p.rating.stars : 4.0,
      reviews: p.rating ? p.rating.count : 0,
      features: ['Quality product'],
      description: 'A product from our catalog.'
    }));

    if (filters.category && filters.category !== 'All') {
      const category = filters.category.toLowerCase();
      results = results.filter(p =>
        p.keywords && p.keywords.some(keyword => keyword.toLowerCase() === category)
      );
    }
    if (filters.maxPrice !== undefined && filters.maxPrice !== null) {
      results = results.filter(p => p.price <= filters.maxPrice);
    }
    if (filters.sort) {
      switch (filters.sort) {
        case 'price-asc':
          results.sort((a, b) => a.price - b.price);
          break;
        case 'price-desc':
          results.sort((a, b) => b.price - a.price);
          break;
        case 'rating-desc':
          results.sort((a, b) => b.rating - a.rating);
          break;
        default:
          break;
      }
    }
    return results;
  },

  getOrders: async () => {
    const response = await axios.get('/api/orders?expand=products');
    return response.data;
  },

  getPaymentSummary: async () => {
    const response = await axios.get('/api/payment-summary');
    return response.data;
  },

  submitOrder: async (orderData) => {
    const response = await axios.post('/api/orders', orderData);
    return response.data;
  },

  getCart: async () => {
    const response = await axios.get('/api/cart-items?expand=product');
    return response.data.map(item => {
      const product = item.product;
      if (!product) return null;
      return {
        id: product.id,
        productId: product.id,
        name: product.name,
        image: product.image?.startsWith('http') ? product.image : `${BASE_URL}/${product.image}`,
        price: product.priceCents / 100,
        quantity: item.quantity,
        deliveryOptionId: item.deliveryOptionId
      };
    }).filter(Boolean);
  },

  syncCart: async (items = []) => {
    const response = await axios.post('/api/cart-items/sync', { items });
    return response.data;
  },

  addCartItem: async (productId, quantity = 1) => {
    const response = await axios.post('/api/cart-items', { productId, quantity });
    return response.data;
  },

  updateCartItem: async (productId, updates) => {
    const response = await axios.put(`/api/cart-items/${productId}`, updates);
    return response.data;
  },

  removeCartItem: async (productId) => {
    await axios.delete(`/api/cart-items/${productId}`);
  },

  getCurrentUser: async () => {
    const response = await axios.get('/api/auth/me');
    return response.data;
  },

  login: async (email, password) => {
    const response = await axios.post('/api/auth/login', { email, password });
    return response.data;
  },

  register: async (name, email, password) => {
    const response = await axios.post('/api/auth/register', { name, email, password });
    return response.data;
  }
};

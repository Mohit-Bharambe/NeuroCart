import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { api } from '../services/api';

const AppContext = createContext();

// Version markers must never clear the entire browser storage; that can erase
// saved sessions and customer data during an ordinary frontend deployment.
const VERSION = '2.1';
localStorage.setItem('nc_version', VERSION);

const readStoredJson = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

const initialState = {
  user: readStoredJson('user', null),
  token: localStorage.getItem('token') || null,
  cart: readStoredJson('cart', []),
  wishlist: readStoredJson('wishlist', []),
  recentlyViewed: readStoredJson('recentlyViewed', []),
  userActions: [],
  searchQuery: '',
  isCartOpen: false,
  isWishlistOpen: false,
  isSessionLoading: Boolean(localStorage.getItem('token')),
};

function appReducer(state, action) {
  switch (action.type) {
    case 'SET_CART':
      return { ...state, cart: action.payload };
    case 'LOGIN':
      return { ...state, user: action.payload.user, token: action.payload.token };
    case 'SET_USER':
      return { ...state, user: action.payload };
    case 'SESSION_READY':
      return { ...state, isSessionLoading: false };
    case 'LOGOUT':
      return { ...state, user: null, token: null, cart: [], wishlist: [], isCartOpen: false, isWishlistOpen: false, isSessionLoading: false };
    case 'ADD_TO_CART': {
      const existingItem = state.cart.find(item => item.id === action.payload.id);
      const newCart = existingItem
        ? state.cart.map(item => item.id === action.payload.id
          ? { ...item, quantity: Math.min(10, item.quantity + 1) }
          : item)
        : [...state.cart, { ...action.payload, quantity: 1 }];
      return {
        ...state,
        cart: newCart,
        userActions: [...state.userActions, {
          type: 'cart_add',
          item: action.payload.name,
          time: new Date().toISOString()
        }]
      };
    }
    case 'REMOVE_FROM_CART':
      return { ...state, cart: state.cart.filter(item => item.id !== action.payload) };
    case 'UPDATE_QUANTITY':
      return {
        ...state,
        cart: state.cart.map(item => item.id === action.payload.id
          ? { ...item, quantity: Math.max(1, Math.min(10, action.payload.quantity)) }
          : item)
      };
    case 'TOGGLE_WISHLIST': {
      const exists = state.wishlist.some(item => item.id === action.payload.id);
      const wishlist = exists
        ? state.wishlist.filter(item => item.id !== action.payload.id)
        : [...state.wishlist, action.payload];
      return {
        ...state,
        wishlist,
        userActions: [...state.userActions, {
          type: exists ? 'wishlist_remove' : 'wishlist_add',
          item: action.payload.name,
          time: new Date().toISOString()
        }]
      };
    }
    case 'ADD_RECENTLY_VIEWED': {
      const filtered = state.recentlyViewed.filter(item => item.id !== action.payload.id);
      return {
        ...state,
        recentlyViewed: [action.payload, ...filtered].slice(0, 5),
        userActions: [...state.userActions, {
          type: 'view_product',
          item: action.payload.name,
          time: new Date().toISOString()
        }]
      };
    }
    case 'SET_SEARCH_QUERY':
      return {
        ...state,
        searchQuery: action.payload,
        userActions: [...state.userActions, {
          type: 'search',
          query: action.payload,
          time: new Date().toISOString()
        }]
      };
    case 'TOGGLE_CART':
      return { ...state, isCartOpen: !state.isCartOpen };
    case 'TOGGLE_WISHLIST_VIEW':
      return { ...state, isWishlistOpen: !state.isWishlistOpen };
    case 'CLOSE_WISHLIST_VIEW':
      return { ...state, isWishlistOpen: false };
    case 'LOG_ACTION':
      return {
        ...state,
        userActions: [...state.userActions, {
          ...action.payload,
          time: new Date().toISOString()
        }]
      };
    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Revalidate persisted sessions on startup. A temporary network failure keeps
  // the cached session; only an explicit 401 clears expired/invalid credentials.
  useEffect(() => {
    if (!state.token) {
      dispatch({ type: 'SESSION_READY' });
      return undefined;
    }

    let active = true;
    api.getCurrentUser()
      .then(async (user) => {
        if (!active) return;
        dispatch({ type: 'SET_USER', payload: user });
        // The server cart is authoritative for signed-in users. Refresh it on
        // every restored session so cached guest/stale cart data cannot linger.
        const serverCart = await api.getCart();
        if (active) dispatch({ type: 'SET_CART', payload: serverCart });
      })
      .catch((error) => {
        if (active && error.response?.status === 401) {
          dispatch({ type: 'LOGOUT' });
        }
      })
      .finally(() => {
        if (active) dispatch({ type: 'SESSION_READY' });
      });

    return () => { active = false; };
  }, [state.token]);

  useEffect(() => {
    localStorage.setItem('user', JSON.stringify(state.user));
    if (state.token) localStorage.setItem('token', state.token);
    else localStorage.removeItem('token');
    localStorage.setItem('cart', JSON.stringify(state.cart));
    localStorage.setItem('wishlist', JSON.stringify(state.wishlist));
    localStorage.setItem('recentlyViewed', JSON.stringify(state.recentlyViewed));
  }, [state.user, state.token, state.cart, state.wishlist, state.recentlyViewed]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  return useContext(AppContext);
}

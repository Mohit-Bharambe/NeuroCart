import { useState, useRef, useEffect } from 'react';
import { Bot, X, Send, Sparkles, ShoppingCart, Check, LoaderCircle, RotateCcw } from 'lucide-react';
import { api } from '../services/api';
import { simulateAIRecommendation } from '../utils/ai';
import { useAppContext } from '../context/AppContext';
import { Link, useLocation } from 'react-router-dom';
import { useToast } from './Toast';

const CHAT_HISTORY_KEY = 'neurocart_chat_history_v1';
const MAX_SAVED_MESSAGES = 30;

export const AIChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const isCheckout = location.pathname === '/checkout';
  const { state, dispatch } = useAppContext();
  const { addToast } = useToast();
  const [addingProductId, setAddingProductId] = useState(null);
  const [addedProductIds, setAddedProductIds] = useState([]);
  const [messages, setMessages] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CHAT_HISTORY_KEY) || '[]');
      const validMessages = Array.isArray(saved)
        ? saved.filter((message) => message && ['ai', 'user'].includes(message.role) && typeof message.text === 'string').slice(-MAX_SAVED_MESSAGES)
        : [];
      if (validMessages.length) return validMessages;
    } catch {
      // Ignore invalid or unavailable browser storage and start a fresh chat.
    }
    return [{
      role: 'ai',
      text: 'Hi! I am your AI shopping assistant. What are you looking for today?',
      products: null
    }];
  });
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (isCheckout) setIsOpen(false);
  }, [isCheckout]);

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(messages.slice(-MAX_SAVED_MESSAGES)));
    } catch {
      // Chat remains usable when storage is disabled or full.
    }
  }, [messages]);

  const handleAddRecommendation = async (product) => {
    if (addingProductId) return;
    setAddingProductId(product.id);
    try {
      if (state.token) {
        await api.addCartItem(product.id, 1);
        dispatch({ type: 'SET_CART', payload: await api.getCart() });
      } else {
        const existingItem = state.cart.find((item) => item.id === product.id);
        if (existingItem && existingItem.quantity >= 10) {
          addToast('Maximum quantity per product is 10.', 'error');
          return;
        }
        dispatch({
          type: 'ADD_TO_CART',
          payload: {
            id: product.id,
            productId: product.id,
            name: product.name,
            image: product.image,
            price: Number(product.price) || 0,
            rating: typeof product.rating === 'number' ? product.rating : product.rating?.stars ?? 0
          }
        });
      }
      setAddedProductIds((current) => current.includes(product.id) ? current : [...current, product.id]);
      addToast(`${product.name} added to cart!`, 'cart');
    } catch (error) {
      addToast(error.response?.data?.error || 'Could not add this product to your cart.', 'error');
    } finally {
      setAddingProductId(null);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userQuery = input.trim();
    setMessages(prev => [...prev, { role: 'user', text: userQuery }]);
    setInput('');
    setIsTyping(true);

    const isGreeting = /^(hi|hello|hey|hii|good morning|good afternoon|good evening|how are you)[!.?,\s]*$/i.test(userQuery);
    if (isGreeting) {
      setMessages(prev => [...prev, {
        role: 'ai',
        text: "Hi! 👋 I can help you find products by category, budget, or product name. For example, try “Show me sports products under ₹2000”. What are you shopping for?",
        products: []
      }]);
      setIsTyping(false);
      return;
    }

    try {
      const history = messages.slice(-20).map((message) => ({
        role: message.role === 'ai' ? 'assistant' : 'user',
        content: message.text,
        ...(message.role === 'ai' && Array.isArray(message.products)
          ? { productIds: message.products.map((product) => product.id) }
          : {})
      }));
      let aiResponse;
      let usedCatalogFallback = false;
      try {
        aiResponse = await api.chatWithAI(userQuery, history);
      } catch (apiError) {
        // A preview may use an older backend without /api/ai/chat. Network
        // failures, missing routes and temporary server errors should degrade
        // to catalog matching rather than a dead-end chat error.
        const status = apiError.response?.status;
        const canUseCatalogFallback = !apiError.response || status === 404 || status >= 500;
        if (!canUseCatalogFallback) throw apiError;
        const previousRecommendation = [...messages].reverse().find(
          (message) => message.role === 'ai' && Array.isArray(message.products) && message.products.length > 0
        );
        aiResponse = await simulateAIRecommendation(userQuery, {
          cart: state.cart,
          recent: state.recentlyViewed,
          previousProducts: previousRecommendation?.products || [],
          history
        });
        usedCatalogFallback = true;
      }
      setMessages(prev => [...prev, {
        role: 'ai',
        text: usedCatalogFallback
          ? `The AI service is temporarily unavailable, so here are catalog-based matches. ${aiResponse.response}`
          : aiResponse.response,
        products: aiResponse.products
      }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'ai', text: e.response?.data?.error || "Sorry, I'm having trouble thinking right now." }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      {/* Floating Action Button */}
      <button 
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-accent to-purple-600 rounded-full flex items-center justify-center text-white shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 z-40 ${isCheckout ? 'hidden' : ''} ${isOpen ? 'opacity-0 pointer-events-none scale-0' : 'opacity-100 scale-100'}`}
      >
        <Sparkles className="w-6 h-6 absolute animate-pulse opacity-50 -top-1 -right-1" />
        <Bot className="w-7 h-7" />
      </button>

      {/* Chat Window */}
      <div className={`fixed bottom-6 right-6 w-[calc(100vw-2rem)] max-w-[380px] h-[min(550px,calc(100dvh-2rem))] bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col z-50 transition-all duration-300 origin-bottom-right ${isCheckout ? 'hidden' : ''} ${isOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-50 pointer-events-none'}`}>
        {/* Header */}
        <div className="bg-gradient-to-r from-gray-900 to-gray-800 text-white p-4 rounded-t-2xl flex justify-between items-center shrink-0 shadow-md">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-full backdrop-blur-sm">
              <Bot className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h3 className="font-bold text-sm tracking-wide flex items-center gap-1">NeuroCart <Sparkles className="w-3 h-3 text-yellow-300"/></h3>
              <p className="text-xs text-gray-300">AI Shopping Assistant</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                const greeting = 'Hi! I am your AI shopping assistant. What are you looking for today?';
                setMessages([{ role: 'ai', text: greeting, products: null }]);
                setAddedProductIds([]);
              }}
              aria-label="Start a new chat"
              title="New chat"
              className="text-gray-300 hover:text-white p-2 hover:bg-white/10 rounded-full transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setIsOpen(false)} aria-label="Close chat" className="text-gray-300 hover:text-white p-1 hover:bg-white/10 rounded-full transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-in slide-in-from-bottom-2 fade-in duration-300`}>
              <div className={`max-w-[85%] rounded-2xl p-3 shadow-sm ${msg.role === 'user' ? 'bg-primary text-white rounded-br-sm' : 'bg-white border border-gray-100 text-gray-800 rounded-bl-sm'}`}>
                <p className="text-sm leading-relaxed">{msg.text}</p>
              </div>
              
              {/* Product Recommendations */}
              {msg.products && msg.products.length > 0 && (
                <div className="mt-3 w-full max-w-[320px] space-y-2">
                  {msg.products.map(p => (
                    <div key={p.id} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm transition-all hover:border-accent/40 hover:shadow-md">
                      <Link
                        to={`/product/${p.id}`}
                        onClick={() => setIsOpen(false)}
                        className="flex min-w-0 flex-1 items-center gap-3 group"
                      >
                        <img
                          src={p.image}
                          className="h-16 w-16 shrink-0 rounded-lg bg-gray-100 object-cover"
                          alt={p.name}
                          loading="lazy"
                        />
                        <div className="min-w-0 flex-1">
                          <h4 className="line-clamp-2 text-xs font-semibold leading-5 text-gray-900 group-hover:text-accent">{p.name}</h4>
                          <div className="mt-1 flex items-center gap-2">
                            <p className="text-sm font-bold text-accent">
                              {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(p.price) || 0)}
                            </p>
                            {p.rating?.stars != null && (
                              <span className="text-[10px] text-amber-600">★ {p.rating.stars}</span>
                            )}
                          </div>
                          <p className="mt-1 text-[10px] font-semibold text-gray-500 group-hover:text-accent">View details</p>
                        </div>
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleAddRecommendation(p)}
                        disabled={addingProductId !== null}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gray-900 px-2.5 py-2 text-[10px] font-semibold text-white transition-colors hover:bg-accent disabled:cursor-wait disabled:opacity-60"
                        aria-label={`Add ${p.name} to cart`}
                      >
                        {addingProductId === p.id
                          ? <LoaderCircle className="h-3 w-3 animate-spin" />
                          : addedProductIds.includes(p.id)
                            ? <Check className="h-3 w-3" />
                            : <ShoppingCart className="h-3 w-3" />}
                        {addingProductId === p.id ? 'Adding' : addedProductIds.includes(p.id) ? 'Added' : 'Add'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          
          {isTyping && (
            <div className="flex items-center gap-2 max-w-[80%] bg-white border border-gray-100 rounded-2xl rounded-bl-sm p-4 w-fit shadow-sm">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-accent/60 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-2 h-2 bg-accent/60 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-2 h-2 bg-accent/60 rounded-full animate-bounce"></span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Area */}
        <div className="p-3 bg-white border-t border-gray-100 rounded-b-2xl shrink-0">
          <div className="relative flex items-center">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask for recommendations..."
              className="w-full bg-gray-100 border-none text-sm rounded-full py-3 pl-4 pr-12 focus:outline-none focus:ring-2 focus:ring-accent/50 transition-shadow"
            />
            <button 
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
              className="absolute right-1.5 p-2 bg-primary text-white rounded-full hover:bg-accent disabled:opacity-50 disabled:hover:bg-primary transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

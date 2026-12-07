
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import API from "../services/api";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [cartItems, setCartItems] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [subtotal, setSubtotal] = useState(0);
  const [cartLoading, setCartLoading] = useState(false);

  const uniqueProducts = cartItems.length;

  const updateCartState = (data) => {
    setCartItems(data.items || []);
    setTotalItems(data.total_items || 0);
    setSubtotal(Number(data.subtotal || 0));
  };

  const fetchCart = async () => {
    if (!isAuthenticated) {
      setCartItems([]);
      setTotalItems(0);
      setSubtotal(0);
      return;
    }

    try {
      setCartLoading(true);

      const response = await API.get("/cart/");
      updateCartState(response.data);
    } catch (error) {
      console.error("Fetch cart error:", error);
    } finally {
      setCartLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      fetchCart();
    }
  }, [isAuthenticated, authLoading]);

  const addToCart = async (productId, quantity = 1) => {
    const response = await API.post("/cart/add/", {
      product_id: productId,
      quantity,
    });

    await fetchCart();

    return response.data;
  };

  const updateQuantity = async (cartItemId, quantity) => {
    const response = await API.patch(
      `/cart/update/${cartItemId}/`,
      { quantity }
    );

    await fetchCart();

    return response.data;
  };

  const removeFromCart = async (cartItemId) => {
    const response = await API.delete(
      `/cart/remove/${cartItemId}/`
    );

    await fetchCart();

    return response.data;
  };

  const clearCart = () => {
    setCartItems([]);
    setTotalItems(0);
    setSubtotal(0);
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        totalItems,
        uniqueProducts,
        subtotal,
        cartLoading,
        fetchCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}

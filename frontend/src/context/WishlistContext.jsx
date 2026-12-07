
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import API from "../services/api";
import { useAuth } from "./AuthContext";

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [wishlistItems, setWishlistItems] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  // Fetch wishlist from Django backend
  const fetchWishlist = async () => {
    if (!isAuthenticated) {
      setWishlistItems([]);
      return;
    }

    try {
      setWishlistLoading(true);

      const response = await API.get("/wishlist/");

      setWishlistItems(response.data.items || []);
    } catch (error) {
      console.error(
        "Fetch wishlist error:",
        error.response?.data || error.message
      );
    } finally {
      setWishlistLoading(false);
    }
  };

  // Load wishlist when authentication changes
  useEffect(() => {
    if (!authLoading) {
      fetchWishlist();
    }
  }, [isAuthenticated, authLoading]);

  // Add product to wishlist
  const addToWishlist = async (productId) => {
    const response = await API.post("/wishlist/add/", {
      product_id: productId,
    });

    await fetchWishlist();

    return response.data;
  };

  // Remove product from wishlist
  const removeFromWishlist = async (wishlistItemId) => {
    const response = await API.delete(
      `/wishlist/remove/${wishlistItemId}/`
    );

    setWishlistItems((previousItems) =>
      previousItems.filter((item) => item.id !== wishlistItemId)
    );

    return response.data;
  };

  // Check whether a product is already wishlisted
  const isWishlisted = (productId) => {
    return wishlistItems.some(
      (item) => item.product.id === productId
    );
  };

  // Find wishlist item using product ID
  const getWishlistItem = (productId) => {
    return wishlistItems.find(
      (item) => item.product.id === productId
    );
  };

  // Clear local wishlist state
  const clearWishlist = () => {
    setWishlistItems([]);
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        wishlistCount: wishlistItems.length,
        wishlistLoading,
        fetchWishlist,
        addToWishlist,
        removeFromWishlist,
        isWishlisted,
        getWishlistItem,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error(
      "useWishlist must be used inside WishlistProvider"
    );
  }

  return context;
}

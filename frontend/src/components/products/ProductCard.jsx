
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";

function ProductCard({ product }) {
  const navigate = useNavigate();

  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();

  const {
    addToWishlist,
    removeFromWishlist,
    isWishlisted,
    getWishlistItem,
  } = useWishlist();

  const [cartLoading, setCartLoading] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [message, setMessage] = useState("");

  const wishlisted = isWishlisted(product.id);
  const wishlistItem = getWishlistItem(product.id);

  const image = product.image || product.image_url;

  const imageUrl = image
    ? image.startsWith("http")
      ? image
      : `http://127.0.0.1:8000${image.startsWith("/") ? "" : "/"}${image}`
    : "";

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    });

 const handleWishlist = async (event) => {
  event.stopPropagation();

  if (!isAuthenticated) {
    navigate("/login");
    return;
  }

  try {
    setWishlistLoading(true);
    setMessage("");

    if (wishlisted && wishlistItem) {
      await removeFromWishlist(wishlistItem.id);
      setMessage("Removed from wishlist");
    } else {
      await addToWishlist(product.id);
      setMessage("❤️ Added to wishlist successfully!");
    }
  } catch (error) {
    console.error("Wishlist error:", error.response?.data || error);
    setMessage("Unable to update wishlist");
  } finally {
    setWishlistLoading(false);
  }
};

  const handleAddToCart = async () => {
  if (!isAuthenticated) {
    navigate("/login");
    return;
  }

  try {
    await addToCart(product.id, 1);

    // If this product is in the wishlist, remove it.
    if (wishlisted && wishlistItem) {
      await removeFromWishlist(wishlistItem.id);
    }

    alert("Product added to cart successfully!");
  } catch (error) {
    console.error("Add to cart error:", error);
    alert("Unable to add product to cart.");
  }
};

  const discount =
    Number(product.original_price) > Number(product.price)
      ? Math.round(
          ((Number(product.original_price) - Number(product.price)) /
            Number(product.original_price)) *
            100
        )
      : 0;

  return (
    <div className="product-card">
      <div
        className="product-card-image-wrapper"
        onClick={() => navigate(`/products/${product.id}`)}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            navigate(`/products/${product.id}`);
          }
        }}
      >
        {discount > 0 && (
          <span className="product-discount-badge">
            {discount}% OFF
          </span>
        )}

        <button
          type="button"
          className={`product-wishlist-btn ${
            wishlisted ? "wishlisted" : ""
          }`}
          onClick={handleWishlist}
          disabled={wishlistLoading}
          aria-label="Toggle wishlist"
        >
          {wishlistLoading ? "…" : wishlisted ? "♥" : "♡"}
        </button>

        {imageUrl && (
          <img
            src={imageUrl}
            alt={product.name}
            className="product-card-image"
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.style.display = "none";

              const placeholder =
                event.currentTarget.parentElement.querySelector(
                  ".product-image-placeholder"
                );

              if (placeholder) {
                placeholder.style.display = "flex";
              }
            }}
          />
        )}

        <div
          className="product-image-placeholder"
          style={{
            display: imageUrl ? "none" : "flex",
            width: "100%",
            height: "100%",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          No Image Available
        </div>
      </div>

      <div className="product-card-body">
        <h6
          className="product-card-title"
          title={product.name}
          onClick={() => navigate(`/products/${product.id}`)}
        >
          {product.name}
        </h6>

        <div className="product-card-prices">
          <span className="product-current-price">
            {formatPrice(product.price)}
          </span>

          {Number(product.original_price) > Number(product.price) && (
            <span className="product-original-price">
              {formatPrice(product.original_price)}
            </span>
          )}
        </div>

        <div className="product-card-stock">
          {product.stock > 0 ? (
            <span className="text-success">In Stock</span>
          ) : (
            <span className="text-danger">Out of Stock</span>
          )}
        </div>

        {message && (
          <small className="product-card-message">
            {message}
          </small>
        )}

        <div className="product-card-buttons">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleAddToCart}
            disabled={cartLoading || product.stock <= 0}
          >
            {cartLoading ? "Adding..." : "Add to Cart"}
          </button>

          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => navigate(`/products/${product.id}`)}
          >
            View
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
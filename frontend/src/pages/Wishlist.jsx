import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useWishlist } from "../context/WishlistContext";
import ProductCard from "../components/products/ProductCard";

function Wishlist() {
  const {
    wishlistItems,
    wishlistCount,
    wishlistLoading,
    fetchWishlist,
  } = useWishlist();

  useEffect(() => {
    fetchWishlist();
  }, []);

  if (wishlistLoading) {
    return (
      <div className="container text-center py-5">
        <div className="spinner-border text-primary" role="status"></div>
        <p className="mt-2">Loading wishlist...</p>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <h2 className="mb-4">
        My Wishlist ❤️
        <span className="badge bg-danger ms-2">{wishlistCount}</span>
      </h2>

      {wishlistItems.length === 0 ? (
        <div className="text-center py-5">
          <h4>Your wishlist is empty</h4>
          <p className="text-muted">Add products to see them here.</p>
          <Link to="/products" className="btn btn-primary">
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="row row-cols-2 row-cols-md-3 row-cols-xl-4 g-4">
          {wishlistItems.map((item) => (
            <div className="col" key={item.id}>
              <ProductCard product={item.product} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Wishlist;
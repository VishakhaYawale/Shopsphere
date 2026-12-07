
import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

function Cart() {
  const {
    cartItems,
    totalItems,
    subtotal,
    cartLoading,
    updateQuantity,
    removeFromCart,
  } = useCart();

  const { isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [updatingId, setUpdatingId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [error, setError] = useState("");

  const priceDetails = useMemo(() => {
    let discountPercent = 0;

    if (totalItems >= 6) {
      discountPercent = 15;
    } else if (totalItems >= 4) {
      discountPercent = 10;
    } else if (totalItems >= 2) {
      discountPercent = 5;
    }

    const discount = (subtotal * discountPercent) / 100;
    const deliveryFee = subtotal >= 200 || subtotal === 0 ? 0 : 40;
    const total = subtotal - discount + deliveryFee;

    return {
      discountPercent,
      discount,
      deliveryFee,
      total,
    };
  }, [subtotal, totalItems]);

  const handleQuantityChange = async (item, newQuantity) => {
    // Check available stock before updating quantity.
    if (newQuantity < 1 || newQuantity > item.product_stock) {
      return;
    }

    try {
      setError("");
      setUpdatingId(item.id);

      await updateQuantity(item.id, newQuantity);
    } catch (err) {
      console.error("Quantity update error:", err);
      setError(
        err.response?.data?.error ||
        "Unable to update product quantity."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRemove = async (itemId) => {
    try {
      setError("");
      setRemovingId(itemId);

      await removeFromCart(itemId);
    } catch (err) {
      console.error("Remove cart item error:", err);
      setError(
        err.response?.data?.error ||
        "Unable to remove product."
      );
    } finally {
      setRemovingId(null);
    }
  };

  if (authLoading || cartLoading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary"></div>
        <p className="mt-3">Loading your cart...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="container py-5 text-center">
        <i className="bi bi-lock display-3 text-muted"></i>
        <h3 className="fw-bold mt-3">Login Required</h3>
        <p className="text-muted">
          Please login to view your shopping cart.
        </p>
        <button
          className="btn btn-primary"
          onClick={() =>
            navigate("/login", { state: { from: "/cart" } })
          }
        >
          Login Now
        </button>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="container py-5">
        <div className="empty-cart text-center">
          <i className="bi bi-cart-x display-1 text-muted"></i>
          <h2 className="fw-bold mt-3">Your Cart is Empty</h2>
          <p className="text-muted">
            Looks like you haven't added anything to your cart yet.
          </p>
          <Link to="/products" className="btn btn-primary px-4">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <div className="mb-4">
        <h2 className="fw-bold">My Shopping Cart</h2>
        <p className="text-muted">
          You have {totalItems} item(s) in your cart.
        </p>
      </div>

      {error && (
        <div className="alert alert-danger">{error}</div>
      )}

      <div className="row g-4">
        <div className="col-lg-8">
          {cartItems.map((item) => (
            <div
              className="card cart-item-card mb-3"
              key={item.id}
            >
              <div className="card-body">
                <div className="row align-items-center g-3">
                  <div className="col-4 col-md-3">
                    <div className="cart-product-image">
                      <img
                        src={
                          item.product_image ||
                          "/placeholder.png"
                        }
                        alt={item.product_name}
                      />
                    </div>
                  </div>

                  <div className="col-8 col-md-5">
                    <h6 className="fw-bold">
                      {item.product_name}
                    </h6>

                    <p className="text-primary fw-bold mb-2">
                      ₹
                      {Number(item.product_price).toLocaleString(
                        "en-IN"
                      )}
                    </p>

                    <div className="quantity-control">
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        disabled={
                          item.quantity <= 1 ||
                          updatingId === item.id
                        }
                        onClick={() =>
                          handleQuantityChange(
                            item,
                            item.quantity - 1
                          )
                        }
                      >
                        <i className="bi bi-dash"></i>
                      </button>

                      <span className="fw-bold px-3">
                        {updatingId === item.id
                          ? "..."
                          : item.quantity}
                      </span>

                      <button
                        className="btn btn-sm btn-outline-secondary"
                        disabled={
                          updatingId === item.id ||
                          item.quantity >= item.product_stock
                        }
                        onClick={() =>
                          handleQuantityChange(
                            item,
                            item.quantity + 1
                          )
                        }
                      >
                        <i className="bi bi-plus"></i>
                      </button>
                    </div>

                    <p className="small text-muted mt-2 mb-0">
                      {item.product_stock} units available
                    </p>

                    <button
                      className="btn btn-link text-danger text-decoration-none p-0 mt-3"
                      disabled={removingId === item.id}
                      onClick={() => handleRemove(item.id)}
                    >
                      {removingId === item.id ? (
                        "Removing..."
                      ) : (
                        <>
                          <i className="bi bi-trash me-1"></i>
                          Remove
                        </>
                      )}
                    </button>
                  </div>

                  <div className="col-12 col-md-4 text-md-end">
                    <span className="text-muted small">
                      Item Total
                    </span>
                    <h5 className="fw-bold mb-0">
                      ₹
                      {Number(item.line_total).toLocaleString(
                        "en-IN"
                      )}
                    </h5>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <Link
            to="/products"
            className="btn btn-outline-primary mt-2"
          >
            <i className="bi bi-arrow-left me-2"></i>
            Continue Shopping
          </Link>
        </div>

        <div className="col-lg-4">
          <div className="card cart-summary-card">
            <div className="card-body p-4">
              <h5 className="fw-bold mb-4">Price Details</h5>

              <div className="d-flex justify-content-between mb-3">
                <span>Price ({totalItems} items)</span>
                <span>
                  ₹
                  {subtotal.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>

              <div className="d-flex justify-content-between mb-3">
                <span>
                  Discount ({priceDetails.discountPercent}%)
                </span>
                <span className="text-success">
                  - ₹
                  {priceDetails.discount.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>

              <div className="d-flex justify-content-between mb-3">
                <span>Delivery Charges</span>
                <span
                  className={
                    priceDetails.deliveryFee === 0
                      ? "text-success"
                      : ""
                  }
                >
                  {priceDetails.deliveryFee === 0
                    ? "FREE"
                    : `₹${priceDetails.deliveryFee}`}
                </span>
              </div>

              <hr />

              <div className="d-flex justify-content-between mb-3">
                <h5 className="fw-bold">Total Amount</h5>
                <h5 className="fw-bold text-primary">
                  ₹
                  {priceDetails.total.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </h5>
              </div>

              {priceDetails.discount > 0 && (
                <div className="alert alert-success small">
                  You saved ₹
                  {priceDetails.discount.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  on this order!
                </div>
              )}

              <button
                className="btn btn-warning w-100 fw-bold py-2"
                onClick={() => navigate("/checkout")}
              >
                Proceed to Checkout
                <i className="bi bi-arrow-right ms-2"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Cart;

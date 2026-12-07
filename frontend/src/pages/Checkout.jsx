
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { useCart } from "../context/CartContext";
import { loadRazorpay } from "../utils/loadRazorpay";

function Checkout() {
  const navigate = useNavigate();

  const {
    cartItems,
    totalItems,
    subtotal,
    cartLoading,
    clearCart,
  } = useCart();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showAddressForm, setShowAddressForm] = useState(false);

  const [placingOrder, setPlacingOrder] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);

  const [error, setError] = useState("");
  const [successOrder, setSuccessOrder] = useState(null);
  const [pendingOrder, setPendingOrder] = useState(null);

  const [addressForm, setAddressForm] = useState({
    full_name: "",
    phone: "",
    address_line1: "",
    address_line2: "",
    landmark: "",
    city: "",
    state: "",
    postal_code: "",
    country: "India",
    is_default: false,
  });

  // Calculate discount and delivery charges.
  const priceDetails = useMemo(() => {
    let discountPercentage = 0;

    if (totalItems >= 6) {
      discountPercentage = 15;
    } else if (totalItems >= 4) {
      discountPercentage = 10;
    } else if (totalItems >= 2) {
      discountPercentage = 5;
    }

    const discount = (subtotal * discountPercentage) / 100;
    const deliveryFee = subtotal >= 200 ? 0 : 40;
    const total = subtotal - discount + deliveryFee;

    return {
      discountPercentage,
      discount,
      deliveryFee,
      total,
    };
  }, [subtotal, totalItems]);

  const formatPrice = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  // Extract a readable error from Django/DRF responses.
  const getErrorMessage = (err, fallback) => {
    const data = err.response?.data;

    if (typeof data?.error === "string") {
      return data.error;
    }

    if (typeof data?.detail === "string") {
      return data.detail;
    }

    if (typeof data?.message === "string") {
      return data.message;
    }

    if (data && typeof data === "object") {
      const firstError = Object.values(data).flat()[0];

      if (typeof firstError === "string") {
        return firstError;
      }
    }

    return fallback;
  };

  // Fetch saved addresses.
  const fetchAddresses = async () => {
    try {
      setLoadingAddresses(true);
      setError("");

      const response = await API.get("/addresses/");
      const addressData = response.data.addresses || [];

      setAddresses(addressData);

      const defaultAddress = addressData.find(
        (address) => address.is_default
      );

      if (defaultAddress) {
        setSelectedAddress(String(defaultAddress.id));
      } else if (addressData.length > 0) {
        setSelectedAddress(String(addressData[0].id));
      }
    } catch (err) {
      console.error("Fetch addresses error:", err);
      setError("Unable to load your saved addresses.");
    } finally {
      setLoadingAddresses(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const handleAddressChange = (e) => {
    const { name, value, type, checked } = e.target;

    setAddressForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // Add a new delivery address.
  const handleAddAddress = async (e) => {
    e.preventDefault();

    try {
      setError("");

      const response = await API.post("/addresses/", addressForm);
      const newAddress = response.data.address;

      await fetchAddresses();

      if (newAddress?.id) {
        setSelectedAddress(String(newAddress.id));
      }

      setShowAddressForm(false);

      setAddressForm({
        full_name: "",
        phone: "",
        address_line1: "",
        address_line2: "",
        landmark: "",
        city: "",
        state: "",
        postal_code: "",
        country: "India",
        is_default: false,
      });
    } catch (err) {
      console.error("Add address error:", err);

      setError(
        getErrorMessage(err, "Unable to add address. Please try again.")
      );
    }
  };

  // Open Razorpay for an already-created ShopSphere order.
  const startPayment = async (order) => {
    if (!order?.id) {
      setError("Order information is missing. Please try again.");
      return;
    }

    try {
      setPaymentProcessing(true);
      setError("");

      // Load Razorpay Checkout script.
      const scriptLoaded = await loadRazorpay();

      if (!scriptLoaded) {
        throw new Error(
          "Unable to load Razorpay. Please check your internet connection."
        );
      }

      // Ask Django to create or retrieve the Razorpay order.
      const paymentResponse = await API.post(
        "/payments/create-order/",
        {
          order_id: order.id,
        }
      );

      const paymentData = paymentResponse.data;

      if (
        !paymentData.key_id ||
        !paymentData.razorpay_order_id ||
        !paymentData.amount
      ) {
        throw new Error("Invalid payment details received from the server.");
      }

      const options = {
        key: paymentData.key_id,
        amount: paymentData.amount,
        currency: paymentData.currency || "INR",

        name: "ShopSphere",
        description: `Payment for order ${order.order_number}`,

        order_id: paymentData.razorpay_order_id,

        handler: async function (razorpayResponse) {
          // Verify payment on the Django backend.
          try {
            setPaymentProcessing(true);
            setError("");

            const verificationResponse = await API.post(
              "/payments/verify/",
              {
                razorpay_order_id:
                  razorpayResponse.razorpay_order_id,

                razorpay_payment_id:
                  razorpayResponse.razorpay_payment_id,

                razorpay_signature:
                  razorpayResponse.razorpay_signature,
              }
            );

            console.log(
              "Payment verification response:",
              verificationResponse.data
            );

            // Show success only after backend verification succeeds.
            setSuccessOrder(order);
            setPendingOrder(null);
            setError("");
          } catch (err) {
            console.error("Payment verification error:", err);

            setError(
              getErrorMessage(
                err,
                "Payment verification failed. Your order is still pending. Please retry or contact support."
              )
            );
          } finally {
            setPaymentProcessing(false);
          }
        },

        prefill: {
          name: "",
          email: "",
          contact: "",
        },

        theme: {
          color: "#0d6efd",
        },

        modal: {
          ondismiss: function () {
            setPaymentProcessing(false);
            setError(
              "Payment window closed. Your order is saved with pending payment. You can retry payment below."
            );
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", function (response) {
        console.error("Razorpay payment failed:", response.error);

        setPaymentProcessing(false);

        setError(
          response.error?.description ||
          "Payment failed. Your order is still pending. Please try again."
        );
      });

      razorpay.open();

      setPaymentProcessing(false);
    } catch (err) {
      console.error("Start payment error:", err);

      setError(
        getErrorMessage(
          err,
          "Unable to start payment. Your order is saved and you can retry."
        )
      );

      setPaymentProcessing(false);
    }
  };

  // Create the ShopSphere order only once.
  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      setError("Please select a delivery address.");
      return;
    }

    if (cartItems.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    try {
      setPlacingOrder(true);
      setError("");

      const response = await API.post("/orders/checkout/", {
        address_id: Number(selectedAddress),
      });

      const createdOrder = response.data.order;

      if (!createdOrder?.id) {
        throw new Error("Order was created, but its details were not returned.");
      }

      // Save the pending order before opening Razorpay.
      setPendingOrder(createdOrder);

      // The backend has already converted cart items into order items.
      clearCart();

      // Start payment for this same order.
      await startPayment(createdOrder);
    } catch (err) {
      console.error("Place order error:", err);

      setError(
        getErrorMessage(
          err,
          "Unable to place your order. Please try again."
        )
      );
    } finally {
      setPlacingOrder(false);
    }
  };

  // Successful payment screen.
  if (successOrder) {
    return (
      <div className="container py-5">
        <div
          className="card shadow-sm border-0 mx-auto text-center p-4"
          style={{ maxWidth: "650px" }}
        >
          <div className="text-success mb-3">
            <i
              className="bi bi-check-circle-fill"
              style={{ fontSize: "65px" }}
            ></i>
          </div>

          <h2 className="fw-bold">Payment Successful!</h2>

          <p className="text-muted">
            Thank you for shopping with ShopSphere.
            Your payment has been verified.
          </p>

          <div className="bg-light rounded p-3 my-3">
            <p className="mb-1 text-muted">Order Number</p>

            <h5 className="fw-bold">
              {successOrder.order_number}
            </h5>

            <p className="mb-1 mt-3 text-muted">Order Total</p>

            <h4 className="text-primary fw-bold">
              {formatPrice(successOrder.total_amount)}
            </h4>

            <span className="badge bg-success">
              Paid / Confirmed
            </span>
          </div>

          <div className="d-flex gap-2 justify-content-center flex-wrap">
            <button
              className="btn btn-primary"
              onClick={() => navigate("/orders")}
            >
              View My Orders
            </button>

            <button
              className="btn btn-outline-primary"
              onClick={() => navigate("/products")}
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pending order screen: retry payment without creating another order.
  if (pendingOrder) {
    return (
      <div className="container py-5">
        <div
          className="card shadow-sm border-0 mx-auto text-center p-4"
          style={{ maxWidth: "650px" }}
        >
          <div className="text-warning mb-3">
            <i
              className="bi bi-exclamation-circle-fill"
              style={{ fontSize: "60px" }}
            ></i>
          </div>

          <h2 className="fw-bold">Order Placed Successfully</h2>

          <p className="text-muted">
            Your order is saved, but payment has not yet been confirmed.
          </p>

          <div className="bg-light rounded p-3 my-3">
            <p className="mb-1 text-muted">Order Number</p>

            <h5 className="fw-bold">
              {pendingOrder.order_number}
            </h5>

            <p className="mb-1 mt-3 text-muted">Order Total</p>

            <h4 className="text-primary fw-bold">
              {formatPrice(pendingOrder.total_amount)}
            </h4>

            <span className="badge bg-warning text-dark">
              Payment Pending
            </span>
          </div>

          {error && (
            <div className="alert alert-warning text-start">
              {error}
            </div>
          )}

          <button
            className="btn btn-primary btn-lg w-100 mb-2"
            onClick={() => startPayment(pendingOrder)}
            disabled={paymentProcessing}
          >
            {paymentProcessing ? (
              <>
                <span className="spinner-border spinner-border-sm me-2"></span>
                Processing...
              </>
            ) : (
              "Retry Payment"
            )}
          </button>

          <button
            className="btn btn-outline-primary"
            onClick={() => navigate("/products")}
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  if (cartLoading || loadingAddresses) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary"></div>
        <p className="mt-3">Preparing checkout...</p>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="container py-5 text-center">
        <i
          className="bi bi-cart-x text-muted"
          style={{ fontSize: "60px" }}
        ></i>

        <h3 className="mt-3">Your cart is empty</h3>

        <p className="text-muted">
          Add some products before proceeding to checkout.
        </p>

        <button
          className="btn btn-primary"
          onClick={() => navigate("/products")}
        >
          Explore Products
        </button>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <h2 className="fw-bold mb-2">Checkout</h2>

      <p className="text-muted mb-4">
        Select your delivery address and review your order.
      </p>

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      <div className="row g-4">
        {/* Delivery address section */}
        <div className="col-lg-7">
          <div className="card border-0 shadow-sm p-4 mb-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">
                <i className="bi bi-geo-alt me-2 text-primary"></i>
                Delivery Address
              </h5>

              <button
                className="btn btn-outline-primary btn-sm"
                onClick={() => setShowAddressForm(!showAddressForm)}
              >
                {showAddressForm ? "Cancel" : "+ Add New Address"}
              </button>
            </div>

            {addresses.length === 0 && !showAddressForm && (
              <div className="alert alert-info">
                You have no saved addresses. Please add a delivery address.
              </div>
            )}

            {addresses.map((address) => (
              <label
                key={address.id}
                className={`checkout-address-card d-block p-3 mb-3 rounded ${
                  String(address.id) === selectedAddress
                    ? "border border-primary bg-light"
                    : "border"
                }`}
              >
                <div className="d-flex gap-3">
                  <input
                    type="radio"
                    name="deliveryAddress"
                    value={address.id}
                    checked={String(address.id) === selectedAddress}
                    onChange={() =>
                      setSelectedAddress(String(address.id))
                    }
                  />

                  <div>
                    <div className="fw-bold">
                      {address.full_name}

                      {address.is_default && (
                        <span className="badge bg-success ms-2">
                          Default
                        </span>
                      )}
                    </div>

                    <div className="small text-muted mt-1">
                      {address.phone}
                    </div>

                    <div className="small mt-2">
                      {address.address_line1},
                      {address.address_line2 && ` ${address.address_line2},`}
                      {address.landmark && ` ${address.landmark},`}
                      {address.city}, {address.state} - {address.postal_code},
                      {address.country}
                    </div>
                  </div>
                </div>
              </label>
            ))}

            {/* New address form */}
            {showAddressForm && (
              <form onSubmit={handleAddAddress} className="mt-4">
                <h6 className="fw-bold mb-3">
                  Add Delivery Address
                </h6>

                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">Full Name *</label>
                    <input
                      className="form-control"
                      name="full_name"
                      value={addressForm.full_name}
                      onChange={handleAddressChange}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Phone *</label>
                    <input
                      className="form-control"
                      name="phone"
                      value={addressForm.phone}
                      onChange={handleAddressChange}
                      type="tel"
                      maxLength="15"
                      required
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label">Address Line 1 *</label>
                    <input
                      className="form-control"
                      name="address_line1"
                      value={addressForm.address_line1}
                      onChange={handleAddressChange}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Address Line 2</label>
                    <input
                      className="form-control"
                      name="address_line2"
                      value={addressForm.address_line2}
                      onChange={handleAddressChange}
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Landmark</label>
                    <input
                      className="form-control"
                      name="landmark"
                      value={addressForm.landmark}
                      onChange={handleAddressChange}
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">City *</label>
                    <input
                      className="form-control"
                      name="city"
                      value={addressForm.city}
                      onChange={handleAddressChange}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">State *</label>
                    <input
                      className="form-control"
                      name="state"
                      value={addressForm.state}
                      onChange={handleAddressChange}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">PIN Code *</label>
                    <input
                      className="form-control"
                      name="postal_code"
                      value={addressForm.postal_code}
                      onChange={handleAddressChange}
                      maxLength="6"
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Country *</label>
                    <input
                      className="form-control"
                      name="country"
                      value={addressForm.country}
                      onChange={handleAddressChange}
                      required
                    />
                  </div>

                  <div className="col-12">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        name="is_default"
                        checked={addressForm.is_default}
                        onChange={handleAddressChange}
                        id="defaultAddress"
                      />

                      <label
                        className="form-check-label"
                        htmlFor="defaultAddress"
                      >
                        Save as default address
                      </label>
                    </div>
                  </div>

                  <div className="col-12">
                    <button
                      type="submit"
                      className="btn btn-success"
                    >
                      Save Address
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Order summary */}
        <div className="col-lg-5">
          <div className="card border-0 shadow-sm p-4 checkout-summary-card">
            <h5 className="fw-bold mb-3">Order Summary</h5>

            {cartItems.map((item) => (
              <div
                key={item.id}
                className="d-flex align-items-center gap-3 mb-3"
              >
                <img
                  src={item.product_image || "/placeholder.png"}
                  alt={item.product_name}
                  style={{
                    width: "65px",
                    height: "65px",
                    objectFit: "contain",
                  }}
                />

                <div className="flex-grow-1">
                  <div className="fw-semibold">
                    {item.product_name}
                  </div>

                  <small className="text-muted">
                    Qty: {item.quantity}
                  </small>
                </div>

                <div className="fw-semibold">
                  {formatPrice(item.line_total)}
                </div>
              </div>
            ))}

            <hr />

            <div className="d-flex justify-content-between mb-2">
              <span>Items ({totalItems})</span>
              <span>{formatPrice(subtotal)}</span>
            </div>

            <div className="d-flex justify-content-between mb-2 text-success">
              <span>
                Discount ({priceDetails.discountPercentage}%)
              </span>

              <span>
                - {formatPrice(priceDetails.discount)}
              </span>
            </div>

            <div className="d-flex justify-content-between mb-2">
              <span>Delivery Fee</span>

              <span>
                {priceDetails.deliveryFee === 0
                  ? "FREE"
                  : formatPrice(priceDetails.deliveryFee)}
              </span>
            </div>

            <hr />

            <div className="d-flex justify-content-between fw-bold fs-5 mb-3">
              <span>Total Amount</span>

              <span className="text-primary">
                {formatPrice(priceDetails.total)}
              </span>
            </div>

            <div className="alert alert-info small">
              You will be redirected to Razorpay's secure checkout
              to complete your payment.
            </div>

            <button
              className="btn btn-primary btn-lg w-100"
              onClick={handlePlaceOrder}
              disabled={
                placingOrder ||
                paymentProcessing ||
                !selectedAddress ||
                addresses.length === 0
              }
            >
              {placingOrder || paymentProcessing ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>
                  Processing...
                </>
              ) : (
                "Place Order & Pay"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;

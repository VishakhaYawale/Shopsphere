
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

function Orders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/orders/");

      // Supports both paginated and non-paginated responses.
      const orderData = Array.isArray(response.data)
        ? response.data
        : response.data.orders || response.data.results || [];

      setOrders(orderData);
    } catch (err) {
      console.error("Fetch orders error:", err);
      setError(
        err.response?.data?.detail ||
        "Unable to load your orders. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const formatPrice = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const getStatusClass = (status) => {
    switch (status) {
      case "DELIVERED":
      case "PAID":
        return "bg-success";

      case "SHIPPED":
      case "CONFIRMED":
        return "bg-primary";

      case "PENDING":
        return "bg-warning text-dark";

      case "CANCELLED":
      case "FAILED":
        return "bg-danger";

      default:
        return "bg-secondary";
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary"></div>
        <p className="mt-3">Loading your orders...</p>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h2 className="fw-bold mb-1">My Orders</h2>
          <p className="text-muted mb-0">
            View and track your ShopSphere purchases.
          </p>
        </div>

        <button
          className="btn btn-outline-primary"
          onClick={() => navigate("/products")}
        >
          Continue Shopping
        </button>
      </div>

      {error && (
        <div className="alert alert-danger">
          {error}
          <button
            className="btn btn-sm btn-outline-danger ms-3"
            onClick={fetchOrders}
          >
            Retry
          </button>
        </div>
      )}

      {!error && orders.length === 0 && (
        <div className="text-center bg-white rounded shadow-sm p-5">
          <i
            className="bi bi-bag-x text-muted"
            style={{ fontSize: "60px" }}
          ></i>

          <h4 className="mt-3 fw-bold">No orders yet</h4>

          <p className="text-muted">
            Your purchases will appear here after checkout.
          </p>

          <button
            className="btn btn-primary"
            onClick={() => navigate("/products")}
          >
            Start Shopping
          </button>
        </div>
      )}

      <div className="row g-4">
        {orders.map((order) => (
          <div className="col-12" key={order.id}>
            <div className="card border-0 shadow-sm order-card">
              <div className="card-body p-4">
                <div className="row align-items-center g-3">
                  <div className="col-md-4">
                    <small className="text-muted">
                      ORDER NUMBER
                    </small>

                    <h6 className="fw-bold mt-1 mb-1">
                      {order.order_number}
                    </h6>

                    <small className="text-muted">
                      Placed on {formatDate(order.created_at)}
                    </small>
                  </div>

                  <div className="col-md-3">
                    <small className="text-muted">
                      ORDER STATUS
                    </small>

                    <div className="mt-2">
                      <span
                        className={`badge ${getStatusClass(
                          order.order_status
                        )}`}
                      >
                        {order.order_status}
                      </span>
                    </div>
                  </div>

                  <div className="col-md-2">
                    <small className="text-muted">
                      PAYMENT
                    </small>

                    <div className="mt-2">
                      <span
                        className={`badge ${getStatusClass(
                          order.payment_status
                        )}`}
                      >
                        {order.payment_status}
                      </span>
                    </div>
                  </div>

                  <div className="col-md-3">
                    <small className="text-muted">
                      TOTAL AMOUNT
                    </small>

                    <h5 className="fw-bold text-primary mt-1 mb-0">
                      {formatPrice(order.total_amount)}
                    </h5>
                  </div>
                </div>

                <hr />

                <div className="row align-items-center g-3">
                  <div className="col-md-8">
                    <h6 className="fw-bold mb-2">
                      Products ({order.items?.length || 0})
                    </h6>

                    {order.items?.map((item) => (
                      <div
                        key={item.id}
                        className="d-flex justify-content-between small mb-2"
                      >
                        <span>
                          {item.product_name} × {item.quantity}
                        </span>

                        <span className="fw-semibold">
                          {formatPrice(item.line_total)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="col-md-4 text-md-end">
                    <button
                      className="btn btn-primary"
                      onClick={() =>
                        navigate(`/orders/${order.id}`)
                      }
                    >
                      View Details
                      <i className="bi bi-arrow-right ms-2"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Orders;

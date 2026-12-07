
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import "./Navbar.css";
import { useWishlist } from "../../context/WishlistContext";

function Navbar() {
  const { cartItems } = useCart();
  const { user, isAuthenticated, logout } = useAuth();

  const navigate = useNavigate();
  const [showAccountMenu, setShowAccountMenu] = useState(false);

  const uniqueProducts = cartItems.length;

  const { wishlistCount } = useWishlist();

  const [searchText, setSearchText] = useState("");

  const handleLogout = () => {
    setShowAccountMenu(false);
    logout();
    navigate("/login");
  };

  const handleMyOrders = () => {
    setShowAccountMenu(false);
    navigate("/orders");
  };

  const handleSearch = (event) => {
  event.preventDefault();

  const query = searchText.trim();

  if (!query) {
    navigate("/products");
    return;
  }

  navigate(`/products?search=${encodeURIComponent(query)}`);
  setSearchText("");
};

  return (
    <nav className="navbar navbar-expand-lg navbar-dark shopsphere-navbar">
      <div className="container shopsphere-navbar-container">

        {/* Brand */}
        <Link className="navbar-brand fw-bold fs-3" to="/">
          Shop<span className="text-warning">Sphere</span>
        </Link>

        {/* Mobile menu button */}
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#shopsphereNavbarContent"
          aria-controls="shopsphereNavbarContent"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div
          className="collapse navbar-collapse"
          id="shopsphereNavbarContent"
        >
          {/* Search */}
          <form className="shopsphere-search" onSubmit={handleSearch}>
  <input
    className="form-control"
    type="search"
    placeholder="Search products, brands and more"
    aria-label="Search products"
    value={searchText}
    onChange={(event) => setSearchText(event.target.value)}
  />

  <button className="btn btn-warning" type="submit">
    <i className="bi bi-search"></i>
  </button>
</form>

          {/* Navbar actions */}
          <ul className="navbar-nav shopsphere-nav-actions">

            {/* Account */}
            {isAuthenticated ? (
              <li className="nav-item account-nav-item">
                <button
                  type="button"
                  className="nav-link account-trigger"
                  onClick={() =>
                    setShowAccountMenu((previous) => !previous)
                  }
                  aria-expanded={showAccountMenu}
                >
                  <i className="bi bi-person-circle"></i>
                  <span>Account</span>
                  <i
                    className={`bi account-chevron ${
                      showAccountMenu
                        ? "bi-chevron-up"
                        : "bi-chevron-down"
                    }`}
                  ></i>
                </button>

                {showAccountMenu && (
                  <div className="account-dropdown">

                    {/* User profile */}
                    <div className="account-profile">
                      <div className="account-avatar">
                        <i className="bi bi-person-fill"></i>
                      </div>

                      <div className="account-profile-info">
                        <h6>
                          Hello, {user?.first_name || "Customer"}!
                        </h6>
                        <small>{user?.email}</small>
                      </div>
                    </div>

                    <div className="account-menu-label">
                      MY ACCOUNT
                    </div>

                    {/* My Orders */}
                    <button
                      type="button"
                      className="account-menu-item"
                      onClick={handleMyOrders}
                    >
                      <span className="account-menu-icon orders-icon">
                        <i className="bi bi-box-seam"></i>
                      </span>

                      <span className="account-menu-text">
                        <strong>My Orders</strong>
                        <small>Track and manage your orders</small>
                      </span>

                      <i className="bi bi-chevron-right account-arrow"></i>
                    </button>

                    <div className="account-menu-divider"></div>

                    {/* Logout */}
                    <button
                      type="button"
                      className="account-menu-item logout-menu-item"
                      onClick={handleLogout}
                    >
                      <span className="account-menu-icon logout-icon">
                        <i className="bi bi-box-arrow-right"></i>
                      </span>

                      <span className="account-menu-text">
                        <strong>Logout</strong>
                        <small>Sign out of your account</small>
                      </span>

                      <i className="bi bi-chevron-right account-arrow"></i>
                    </button>
                  </div>
                )}
              </li>
            ) : (
              <li className="nav-item">
                <Link className="nav-link navbar-action-link" to="/login">
                  <i className="bi bi-person-circle me-1"></i>
                  Login
                </Link>
              </li>
            )}

            {/* Wishlist */}
            <li className="nav-item">
  <Link to="/wishlist" className="nav-link wishlist-nav-link">
    <i className="bi bi-heart me-1"></i>
    Wishlist

    {wishlistCount > 0 && (
      <span className="wishlist-count-badge">
        {wishlistCount}
      </span>
    )}
  </Link>
</li>

            {/* Cart */}
            <li className="nav-item">
              <Link
                className="nav-link navbar-action-link cart-nav-link"
                to="/cart"
              >
                <span className="cart-icon-wrapper">
                  <i className="bi bi-cart3 fs-5"></i>

                  {uniqueProducts > 0 && (
                    <span className="cart-count-badge">
                      {uniqueProducts > 99 ? "99+" : uniqueProducts}
                    </span>
                  )}
                </span>

                <span>Cart</span>
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;

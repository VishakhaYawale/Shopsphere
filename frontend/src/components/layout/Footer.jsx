
import React from "react";

function Footer() {
  return (
    <footer className="shopsphere-footer">
      <div className="container text-center">
        <h4 className="fw-bold">ShopSphere</h4>

        <p>Everything you love, all in one place.</p>

        <p className="mb-0">
          © {new Date().getFullYear()} ShopSphere. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export default Footer;

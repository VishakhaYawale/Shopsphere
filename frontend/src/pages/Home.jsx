
import React from "react";
import { useNavigate } from "react-router-dom";

function Home() {
  const navigate = useNavigate();

  const categories = [
    { name: "Electronics", slug: "electronics", icon: "bi-tv" },
    { name: "Men", slug: "men", icon: "bi-person" },
    { name: "Women", slug: "women", icon: "bi-handbag" },
    { name: "Footwear", slug: "footwear", icon: "bi-bag" },
    { name: "Jewellery", slug: "jewellery", icon: "bi-gem" },
    { name: "Home & Furniture", slug: "home-furniture", icon: "bi-house" },
  ];

  const handleCategoryClick = (slug) => {
    navigate(`/products?category=${slug}`);
  };

  return (
    <div>
      <section className="category-section">
        <div className="container">
          <div className="row text-center">
            {categories.map((category) => (
              <div className="col-4 col-md-2 mb-3" key={category.name}>
                <div
                  className="category-card"
                  role="button"
                  tabIndex={0}
                  onClick={() => handleCategoryClick(category.slug)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      handleCategoryClick(category.slug);
                    }
                  }}
                >
                  <i className={`bi ${category.icon}`}></i>
                  <p>{category.name}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hero-section">
        <div className="container">
          <div className="hero-content">
            <span className="badge bg-warning text-dark mb-3">
              Welcome to ShopSphere
            </span>

            <h1>Discover Something Amazing</h1>

            <p>
              Explore fashion, electronics and lifestyle products
              at amazing prices.
            </p>

            <button
              className="btn btn-warning btn-lg"
              onClick={() => navigate("/products")}
            >
              Explore Products
            </button>
          </div>
        </div>
      </section>

      <section className="container py-5">
        <h2 className="fw-bold">Welcome to ShopSphere</h2>
        <p className="text-muted">
          Your favourite products, all in one place.
        </p>
      </section>
    </div>
  );
}

export default Home;

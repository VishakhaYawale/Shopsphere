
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import API from "../services/api";
import ProductCard from "../components/products/ProductCard";

function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchParams, setSearchParams] = useSearchParams();

  const selectedCategory = searchParams.get("category") || "";
  const searchQuery = searchParams.get("search") || "";

  const categoryNames = {
    electronics: "Electronics",
    men: "Men",
    women: "Women",
    footwear: "Footwear",
    jewellery: "Jewellery",
    "home-furniture": "Home & Furniture",
  };

  const categoryAliases = {
    electronics: ["electronics"],
    men: ["men", "mens", "mens clothing", "men clothing"],
    women: ["women", "womens", "womens clothing", "women clothing"],
    footwear: ["footwear", "shoes", "shoe"],
    jewellery: ["jewellery", "jewelry", "jewelery"],
    "home-furniture": [
      "home furniture",
      "home and furniture",
      "furniture",
      "home decor",
    ],
  };

  const normalize = (value) =>
    String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

  const getProductCategory = (product) => {
    const category = product.category;

    if (typeof category === "string") {
      return category;
    }

    return (
      product.category_name ||
      category?.name ||
      category?.title ||
      category?.slug ||
      ""
    );
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/products/");

      const productData = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      setProducts(productData);
    } catch (err) {
      console.error("Product API error:", err);
      setError("Unable to load products. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const filteredProducts = products.filter((product) => {
    // Category filtering
    if (selectedCategory) {
      const productCategory = normalize(getProductCategory(product));

      const aliases = categoryAliases[selectedCategory] || [
        selectedCategory,
      ];

      const categoryMatches = aliases.some(
        (alias) => normalize(alias) === productCategory
      );

      if (!categoryMatches) return false;
    }

    // Search filtering
    if (searchQuery.trim()) {
      const searchText = searchQuery.toLowerCase().trim();

      const searchableText = [
        product.name,
        product.description,
        product.brand,
        getProductCategory(product),
      ]
        .join(" ")
        .toLowerCase();

      if (!searchableText.includes(searchText)) {
        return false;
      }
    }

    return true;
  });

  const handleShowAll = () => {
    setSearchParams({});
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary"></div>
        <p className="mt-3">Loading products...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">{error}</div>
        <button className="btn btn-primary" onClick={fetchProducts}>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h2 className="fw-bold">
            {searchQuery
              ? `Search Results: ${searchQuery}`
              : categoryNames[selectedCategory] || "Explore Products"}
          </h2>

          <p className="text-muted mb-0">
            {searchQuery
              ? `Showing results for "${searchQuery}"`
              : selectedCategory
              ? `Explore ${categoryNames[selectedCategory] || selectedCategory} products at ShopSphere.`
              : "Discover amazing products at ShopSphere."}
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <span className="badge bg-primary fs-6">
            {filteredProducts.length} Products
          </span>

          {(selectedCategory || searchQuery) && (
            <button
              className="btn btn-outline-primary"
              onClick={handleShowAll}
            >
              Show All Products
            </button>
          )}
        </div>
      </div>

      {filteredProducts.length > 0 ? (
        <div className="row row-cols-2 row-cols-md-3 row-cols-xl-4 g-4 product-grid">
          {filteredProducts.map((product) => (
            <div className="col" key={product.id}>
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-5">
          <i className="bi bi-box-seam display-3 text-muted"></i>
          <h5 className="mt-3">No products found</h5>
          <p className="text-muted">
            No matching products are available.
          </p>

          <button className="btn btn-primary" onClick={handleShowAll}>
            View All Products
          </button>
        </div>
      )}
    </div>
  );
}

export default Products;

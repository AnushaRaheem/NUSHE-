document.addEventListener("DOMContentLoaded", function () {
  const productGrid = document.querySelector("[data-product-grid]");
  if (!productGrid) {
    return;
  }

  const products = Array.isArray(window.products) ? window.products : [];
  const categories = ["Clothes", "Shoes", "Bags", "Accessories"];
  const categoryButtons = document.querySelectorAll("[data-category-filter]");
  const sortSelect = document.querySelector("[data-sort-products]");
  const priceRange = document.querySelector("[data-price-range]");
  const priceOutput = document.querySelector("[data-price-output]");
  const resultsCount = document.querySelector("[data-results-count]");
  const emptyMessage = document.querySelector("[data-empty-products]");
  const searchInput = document.querySelector("#site-search");
  const urlParams = new URLSearchParams(window.location.search);
  const requestedCategory = (urlParams.get("category") || "").trim().toLowerCase();
  let selectedCategory = categories.some(function (category) {
    return category.toLowerCase() === requestedCategory;
  }) ? requestedCategory : "all";
  let searchQuery = window.normalizeNusheSearchQuery(urlParams.get("q"));
  let searchDebounce;

  if (searchInput && urlParams.has("q")) {
    searchInput.value = urlParams.get("q");
  }

  const maximumPrice = products.reduce(function (maximum, product) {
    return Math.max(maximum, product.price);
  }, 0);
  let selectedMaximumPrice = maximumPrice;
  if (priceRange) {
    priceRange.max = String(maximumPrice);
    priceRange.value = String(maximumPrice);
  }

  const priceFormatter = new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0
  });
  const originalOrder = new Map(products.map(function (product, index) {
    return [product.id, index];
  }));

  function updateSearchUrl(query) {
    const url = new URL(window.location.href);
    if (query) {
      url.searchParams.set("q", query);
    } else {
      url.searchParams.delete("q");
    }
    window.history.replaceState(null, "", url);
  }

  function updateCategoryUrl(category) {
    const url = new URL(window.location.href);
    if (category === "all") {
      url.searchParams.delete("category");
    } else {
      url.searchParams.set("category", category);
    }
    window.history.replaceState(null, "", url);
  }

  function setSelectedCategory(category) {
    selectedCategory = category;
    categoryButtons.forEach(function (button) {
      const isSelected = button.dataset.categoryFilter === category;
      button.classList.toggle("is-selected", isSelected);
      button.setAttribute("aria-pressed", String(isSelected));
    });
  }

  function appendHighlightedName(element, name) {
    if (!searchQuery) {
      element.textContent = name;
      return;
    }

    const escapedQuery = searchQuery
      .split(" ")
      .map(function (part) {
        return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      })
      .join("\\s+");
    const matches = new RegExp(escapedQuery, "gi");
    let lastIndex = 0;
    let match = matches.exec(name);

    while (match) {
      element.appendChild(document.createTextNode(name.slice(lastIndex, match.index)));
      const mark = document.createElement("mark");
      mark.className = "shop-name-match";
      mark.textContent = match[0];
      element.appendChild(mark);
      lastIndex = matches.lastIndex;
      match = matches.exec(name);
    }

    element.appendChild(document.createTextNode(name.slice(lastIndex)));
  }

  function createProductCard(product) {
    const card = document.createElement("article");
    card.className = "card shop-product-card";

    const art = document.createElement("div");
    art.className = "shop-product-art";
    art.style.background = "linear-gradient(135deg, " + product.gradient[0] + ", " + product.gradient[1] + ")";

    const image = document.createElement("img");
    image.className = "shop-product-image";
    image.src = product.image;
    image.alt = product.name + " illustration";
    image.loading = "lazy";
    image.decoding = "async";
    art.appendChild(image);

    if (product.tag) {
      const tag = document.createElement("span");
      tag.className = "badge shop-product-tag";
      tag.textContent = product.tag;
      art.appendChild(tag);
    }

    const content = document.createElement("div");
    content.className = "shop-product-content";

    const category = document.createElement("p");
    category.className = "shop-product-category";
    category.textContent = product.category;

    const title = document.createElement("h3");
    title.className = "shop-product-name";
    appendHighlightedName(title, product.name);

    const description = document.createElement("p");
    description.className = "shop-product-description";
    description.textContent = product.description;

    const details = document.createElement("div");
    details.className = "shop-product-details";

    const rating = document.createElement("div");
    rating.className = "shop-rating";
    rating.setAttribute("aria-label", product.rating + " out of 5 stars");

    const stars = document.createElement("span");
    stars.className = "shop-stars";
    stars.setAttribute("aria-hidden", "true");
    const emptyStars = document.createElement("span");
    emptyStars.className = "shop-stars-empty";
    emptyStars.textContent = "★★★★★";
    const filledStars = document.createElement("span");
    filledStars.className = "shop-stars-filled";
    filledStars.textContent = "★★★★★";
    filledStars.style.width = (product.rating / 5 * 100) + "%";
    stars.append(emptyStars, filledStars);

    const ratingValue = document.createElement("span");
    ratingValue.className = "shop-rating-value";
    ratingValue.textContent = product.rating.toFixed(1);
    rating.append(stars, ratingValue);

    const price = document.createElement("p");
    price.className = "shop-product-price";
    price.textContent = priceFormatter.format(product.price);

    details.append(rating, price);

    const addButton = document.createElement("button");
    addButton.className = "btn shop-add-button";
    addButton.type = "button";
    addButton.textContent = "Add to Cart";
    addButton.addEventListener("click", function () {
      window.nusheCart.increment();
      addButton.textContent = "Added to Cart";
      addButton.setAttribute("aria-label", product.name + " added to cart");
      window.setTimeout(function () {
        addButton.textContent = "Add to Cart";
        addButton.setAttribute("aria-label", "Add " + product.name + " to cart");
      }, 1400);
    });

    content.append(category, title, description, details, addButton);
    card.append(art, content);
    return card;
  }

  function renderProducts() {
    const visibleProducts = products.filter(function (product) {
      const matchesCategory = selectedCategory === "all" ||
        product.category.toLowerCase() === selectedCategory;
      const searchableText = [
        product.name,
        product.category,
        product.tag,
        product.description
      ].join(" ");
      const normalizedSearchableText = window.normalizeNusheSearchQuery(searchableText);
      const matchesQuery = !searchQuery || normalizedSearchableText.includes(searchQuery);
      return matchesCategory && matchesQuery && product.price <= selectedMaximumPrice;
    });

    if (sortSelect) {
      switch (sortSelect.value) {
        case "price-low-high":
          visibleProducts.sort(function (a, b) { return a.price - b.price; });
          break;
        case "price-high-low":
          visibleProducts.sort(function (a, b) { return b.price - a.price; });
          break;
        case "rating":
          visibleProducts.sort(function (a, b) { return b.rating - a.rating; });
          break;
        default:
          visibleProducts.sort(function (a, b) {
            return originalOrder.get(a.id) - originalOrder.get(b.id);
          });
      }
    }

    productGrid.replaceChildren();
    visibleProducts.forEach(function (product) {
      productGrid.appendChild(createProductCard(product));
    });

    const hasProducts = visibleProducts.length > 0;
    productGrid.hidden = !hasProducts;
    emptyMessage.hidden = hasProducts;
    resultsCount.replaceChildren();

    if (searchQuery) {
      const resultLabel = visibleProducts.length === 1 ? " result" : " results";
      resultsCount.appendChild(document.createTextNode(
        'Showing ' + visibleProducts.length + resultLabel + ' for "' + searchQuery + '" '
      ));
      const clearSearch = document.createElement("a");
      clearSearch.href = "#";
      clearSearch.className = "clear-search-link";
      clearSearch.textContent = "Clear search";
      clearSearch.addEventListener("click", function (event) {
        event.preventDefault();
        window.clearTimeout(searchDebounce);
        searchQuery = "";
        if (searchInput) {
          searchInput.value = "";
        }
        updateSearchUrl("");
        renderProducts();
      });
      resultsCount.appendChild(clearSearch);
    } else {
      resultsCount.textContent = "Showing " + visibleProducts.length +
        (visibleProducts.length === 1 ? " piece" : " pieces");
    }
  }

  function applySearchQuery(query) {
    window.clearTimeout(searchDebounce);
    searchQuery = window.normalizeNusheSearchQuery(query);
    updateSearchUrl(searchQuery);
    renderProducts();
  }

  function updatePriceOutput() {
    if (priceOutput) {
      priceOutput.textContent = priceFormatter.format(selectedMaximumPrice);
    }
  }

  categoryButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      const category = button.dataset.categoryFilter;
      setSelectedCategory(category);
      updateCategoryUrl(category);
      renderProducts();
    });
  });

  if (sortSelect) {
    sortSelect.addEventListener("change", renderProducts);
  }

  if (priceRange) {
    priceRange.addEventListener("input", function () {
      selectedMaximumPrice = Number(priceRange.value);
      updatePriceOutput();
      renderProducts();
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      window.clearTimeout(searchDebounce);
      searchDebounce = window.setTimeout(function () {
        applySearchQuery(searchInput.value);
      }, 200);
    });
  }

  window.addEventListener("nushe:shop-search", function (event) {
    applySearchQuery(event.detail.query);
  });

  const clearFiltersButton = document.querySelector("[data-clear-filters]");
  if (clearFiltersButton) {
    clearFiltersButton.addEventListener("click", function () {
      setSelectedCategory("all");
      searchQuery = "";
      selectedMaximumPrice = maximumPrice;
      if (searchInput) {
        searchInput.value = "";
      }
      if (priceRange) {
        priceRange.value = String(maximumPrice);
      }
      if (sortSelect) {
        sortSelect.value = "newest";
      }
      updatePriceOutput();
      window.history.replaceState(null, "", window.location.pathname);
      renderProducts();
    });
  }

  setSelectedCategory(selectedCategory);
  updatePriceOutput();
  renderProducts();
});

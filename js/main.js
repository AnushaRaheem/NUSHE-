const savedCartCount = Number.parseInt(window.localStorage.getItem("nushe-cart-count"), 10);
window.normalizeNusheSearchQuery = function (value) {
  return String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
};

function getProductSearchText(product) {
  return window.normalizeNusheSearchQuery([
    product.name,
    product.category,
    product.tag,
    product.description
  ].join(" "));
}

window.nusheCart = {
  count: Number.isSafeInteger(savedCartCount) && savedCartCount >= 0 ? savedCartCount : 0,
  increment: function () {
    this.count += 1;
    window.localStorage.setItem("nushe-cart-count", String(this.count));
    updateCartCounter(this.count);
  }
};

function updateCartCounter(count) {
  document.querySelectorAll("[data-cart-count]").forEach(function (counter) {
    counter.textContent = String(count);
    counter.closest("[data-cart-link]").setAttribute(
      "aria-label",
      "Shopping bag, " + count + (count === 1 ? " item" : " items")
    );
  });
}

function initializeScrollReveal() {
  const main = document.querySelector("main");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!main || prefersReducedMotion || !("IntersectionObserver" in window)) {
    return;
  }

  const selector = "main > section, main .card";
  const revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  function observeRevealTargets(root) {
    if (root.nodeType !== Node.ELEMENT_NODE) {
      return;
    }

    const targets = [];
    if (root.matches(selector)) {
      targets.push(root);
    }
    root.querySelectorAll(selector).forEach(function (target) {
      targets.push(target);
    });

    targets.forEach(function (target) {
      if (!target.classList.contains("reveal")) {
        target.classList.add("reveal");
        revealObserver.observe(target);
      } else if (!target.hidden && !target.classList.contains("is-visible")) {
        revealObserver.unobserve(target);
        revealObserver.observe(target);
      }
    });
  }

  observeRevealTargets(main);

  // Shop cards are rendered after the shared page setup, so observe inserted cards too.
  const mutationObserver = new MutationObserver(function (records) {
    records.forEach(function (record) {
      if (record.type === "attributes" && !record.target.hidden) {
        observeRevealTargets(record.target);
      } else {
        record.addedNodes.forEach(observeRevealTargets);
      }
    });
  });
  mutationObserver.observe(main, {
    attributes: true,
    attributeFilter: ["hidden"],
    childList: true,
    subtree: true
  });
}

document.addEventListener("DOMContentLoaded", function () {
  const year = document.querySelector("[data-current-year]");
  if (year) {
    year.textContent = new Date().getFullYear();
  }
  updateCartCounter(window.nusheCart.count);

  const menuToggle = document.querySelector("[data-menu-toggle]");
  const navigation = document.querySelector("[data-navigation]");
  if (menuToggle && navigation) {
    menuToggle.addEventListener("click", function () {
      const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isExpanded));
      menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation menu" : "Close navigation menu");
      navigation.classList.toggle("is-open", !isExpanded);
    });
  }

  const backToTopButton = document.querySelector("[data-back-to-top]");
  if (backToTopButton) {
    const updateBackToTopVisibility = function () {
      backToTopButton.hidden = window.scrollY < 420;
    };

    window.addEventListener("scroll", updateBackToTopVisibility, { passive: true });
    backToTopButton.addEventListener("click", function () {
      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth"
      });
    });
    updateBackToTopVisibility();
  }

  const searchForm = document.querySelector("[data-search-form]");
  if (searchForm) {
    const searchInput = searchForm.querySelector("input[type='search']");
    const suggestionList = document.createElement("div");
    const products = Array.isArray(window.products) ? window.products : [];
    let activeSuggestionIndex = -1;

    suggestionList.className = "search-suggestions";
    suggestionList.id = "site-search-suggestions";
    suggestionList.setAttribute("role", "listbox");
    suggestionList.setAttribute("aria-label", "Search suggestions");
    suggestionList.hidden = true;
    document.body.appendChild(suggestionList);

    searchInput.setAttribute("role", "combobox");
    searchInput.setAttribute("aria-autocomplete", "list");
    searchInput.setAttribute("aria-controls", suggestionList.id);
    searchInput.setAttribute("aria-expanded", "false");

    function hideSuggestions() {
      suggestionList.hidden = true;
      activeSuggestionIndex = -1;
      searchInput.setAttribute("aria-expanded", "false");
      searchInput.removeAttribute("aria-activedescendant");
    }

    function positionSuggestions() {
      if (suggestionList.hidden) {
        return;
      }

      const bounds = searchForm.getBoundingClientRect();
      suggestionList.style.top = bounds.bottom + 8 + "px";
      suggestionList.style.left = bounds.left + "px";
      suggestionList.style.width = bounds.width + "px";
    }

    function setActiveSuggestion(index) {
      const options = suggestionList.querySelectorAll("[role='option']");
      options.forEach(function (option, optionIndex) {
        const isActive = optionIndex === index;
        option.classList.toggle("is-active", isActive);
        option.setAttribute("aria-selected", String(isActive));
      });
      activeSuggestionIndex = index;
      if (options[index]) {
        searchInput.setAttribute("aria-activedescendant", options[index].id);
      }
    }

    function submitSearch() {
      if (typeof searchForm.requestSubmit === "function") {
        searchForm.requestSubmit();
      } else {
        searchForm.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      }
    }

    function renderSuggestions() {
      const query = window.normalizeNusheSearchQuery(searchInput.value);
      suggestionList.replaceChildren();
      activeSuggestionIndex = -1;

      if (!query) {
        hideSuggestions();
        return;
      }

      const matches = products.filter(function (product) {
        return getProductSearchText(product).includes(query);
      }).slice(0, 5);

      if (matches.length === 0) {
        hideSuggestions();
        return;
      }

      matches.forEach(function (product, index) {
        const option = document.createElement("button");
        option.className = "search-suggestion";
        option.type = "button";
        option.id = "site-search-option-" + index;
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", "false");
        option.tabIndex = -1;

        const name = document.createElement("span");
        name.className = "search-suggestion-name";
        name.textContent = product.name;
        const category = document.createElement("span");
        category.className = "search-suggestion-category";
        category.textContent = product.category;

        option.append(name, category);
        option.addEventListener("click", function () {
          searchInput.value = product.name;
          hideSuggestions();
          submitSearch();
        });
        suggestionList.appendChild(option);
      });

      suggestionList.hidden = false;
      searchInput.setAttribute("aria-expanded", "true");
      positionSuggestions();
    }

    searchInput.addEventListener("input", renderSuggestions);
    searchInput.addEventListener("focus", renderSuggestions);
    window.addEventListener("resize", positionSuggestions);
    window.addEventListener("scroll", positionSuggestions, true);
    searchInput.addEventListener("keydown", function (event) {
      const options = suggestionList.querySelectorAll("[role='option']");

      if (event.key === "Escape") {
        hideSuggestions();
        return;
      }

      if ((event.key === "ArrowDown" || event.key === "ArrowUp") && options.length > 0) {
        event.preventDefault();
        const direction = event.key === "ArrowDown" ? 1 : -1;
        const wrappedIndex = activeSuggestionIndex < 0
          ? (direction > 0 ? 0 : options.length - 1)
          : (activeSuggestionIndex + direction + options.length) % options.length;
        setActiveSuggestion(wrappedIndex);
      } else if (event.key === "Enter" && activeSuggestionIndex >= 0) {
        event.preventDefault();
        options[activeSuggestionIndex].click();
      }
    });

    document.addEventListener("click", function (event) {
      if (!searchForm.contains(event.target) && !suggestionList.contains(event.target)) {
        hideSuggestions();
      }
    });

    searchForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const query = window.normalizeNusheSearchQuery(searchInput.value);
      searchInput.value = query;
      hideSuggestions();

      if (document.querySelector("[data-product-grid]")) {
        window.dispatchEvent(new CustomEvent("nushe:shop-search", {
          detail: { query: query }
        }));
      } else {
        window.location.href = "shop.html?q=" + encodeURIComponent(query);
      }
    });

  }

  const featuredList = document.querySelector("[data-featured-products]");
  if (featuredList) {
    const products = Array.isArray(window.products) ? window.products : [];
    const featuredProducts = products.filter(function (product) {
      return product.featured;
    }).slice(0, 4);
    const priceFormatter = new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: "PKR",
      maximumFractionDigits: 0
    });

    featuredProducts.forEach(function (product) {
      const card = document.createElement("article");
      card.className = "card product-card";

      const artwork = document.createElement("div");
      artwork.className = "product-art";
      if (Array.isArray(product.gradient) && product.gradient.length === 2) {
        artwork.style.background = "linear-gradient(135deg, " + product.gradient[0] + ", " + product.gradient[1] + ")";
      }
      const productImage = document.createElement("img");
      productImage.className = "product-art-image";
      productImage.src = product.image;
      productImage.alt = product.name + " illustration";
      productImage.loading = "lazy";
      productImage.decoding = "async";
      artwork.appendChild(productImage);

      const content = document.createElement("div");
      content.className = "product-card-content";
      const category = document.createElement("p");
      category.className = "product-category";
      category.textContent = product.category;

      const title = document.createElement("h3");
      title.textContent = product.name;

      const description = document.createElement("p");
      description.className = "product-description";
      description.textContent = product.description;

      const footer = document.createElement("div");
      footer.className = "product-card-footer";
      const price = document.createElement("span");
      price.className = "product-price";
      price.textContent = priceFormatter.format(product.price);

      const shopLink = document.createElement("a");
      shopLink.href = "shop.html?category=" + encodeURIComponent(product.category.toLowerCase());
      shopLink.textContent = "Discover";
      shopLink.setAttribute("aria-label", "Discover " + product.name);

      footer.append(price, shopLink);
      content.append(category, title, description, footer);
      card.append(artwork, content);
      featuredList.appendChild(card);
    });
  }

  const newsletterForm = document.querySelector("[data-newsletter-form]");
  if (newsletterForm) {
    newsletterForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const message = newsletterForm.querySelector("[data-newsletter-message]");
      if (message) {
        message.textContent = "Thank you for joining us. Watch your inbox for a little NUSHE` glow.";
      }
      newsletterForm.reset();
    });
  }

  initializeScrollReveal();
});

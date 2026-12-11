document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("catalog-products");
  const searchInput = document.getElementById("search-input");
  const categoryFilter = document.getElementById("category-filter");
  const sortFilter = document.getElementById("sort-filter");
  const sizeFilter = document.getElementById("size-filter");
  const priceFilter = document.getElementById("price-filter");
  const resultCount = document.getElementById("product-result-count");
  const emptyState = document.getElementById("no-products");

  function renderProducts() {
    const keyword = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;
    const selectedSize = sizeFilter?.value || "Semua";
    const maxPrice = priceFilter?.value || "all";
    let filtered = products.filter(product => {
      const matchesKeyword = product.name.toLowerCase().includes(keyword) || product.brand.toLowerCase().includes(keyword);
      const matchesCategory = category === "Semua" || product.category === category;
      const matchesSize = selectedSize === "Semua" || product.sizes.includes(Number(selectedSize));
      const matchesPrice = maxPrice === "all" || product.price < Number(maxPrice);
      return matchesKeyword && matchesCategory && matchesSize && matchesPrice;
    });

    // Selection: pilihan pengurutan ditentukan dengan switch.
    switch (sortFilter.value) {
      case "low": filtered.sort((a, b) => a.price - b.price); break;
      case "high": filtered.sort((a, b) => b.price - a.price); break;
      case "name": filtered.sort((a, b) => a.name.localeCompare(b.name)); break;
      default: filtered.sort((a, b) => a.id - b.id);
    }

    const favorites = JSON.parse(localStorage.getItem("stepup_favorites") || "[]");
    grid.innerHTML = filtered.map(product => `
      <article class="product-card catalog-card">
        <div class="product-image-wrap">
          ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ""}
          <img src="${product.image}" alt="${product.name}" loading="lazy">
          <button class="favorite-toggle ${favorites.includes(product.id) ? "is-favorite" : ""}" data-favorite="${product.id}" type="button" aria-label="Tambah ke favorit">♥</button>
        </div>
        <div class="product-info">
          <div class="product-meta"><span>${product.brand}</span><span>${product.category}</span></div>
          <h3>${product.name}</h3><p class="product-description">${product.description}</p><p class="stock-label">Stok tersedia: ${product.stock ?? 10}</p>
          <div class="product-bottom"><div><strong>${formatRupiah(product.price)}</strong>${product.oldPrice ? `<del>${formatRupiah(product.oldPrice)}</del>` : ""}</div></div>
          <div class="purchase-controls">
            <label class="size-select">Ukuran <select class="size-choice" data-product-id="${product.id}">${product.sizes.map(size => `<option value="${size}">${size}</option>`).join("")}</select></label>
            <button class="button button-dark add-cart-button" data-product-id="${product.id}" type="button">＋ Keranjang</button>
          </div>
        </div>
      </article>`).join("");

    resultCount.textContent = `Menampilkan ${filtered.length} dari ${products.length} produk`;
    emptyState.classList.toggle("hidden", filtered.length !== 0);
    grid.classList.toggle("hidden", filtered.length === 0);
  }

  searchInput.addEventListener("input", renderProducts);
  categoryFilter.addEventListener("change", renderProducts);
  sortFilter.addEventListener("change", renderProducts);
  sizeFilter?.addEventListener("change", renderProducts);
  priceFilter?.addEventListener("change", renderProducts);

  // Event delegation: menangani klik tombol dari kartu produk.
  grid.addEventListener("click", event => {
    const button = event.target.closest(".add-cart-button");
    if (!button) return;
    const productId = button.dataset.productId;
    const sizeSelect = grid.querySelector(`.size-choice[data-product-id="${productId}"]`);
    const selectedProduct = products.find(item => item.id === Number(productId));
    const inCart = getCart().filter(item => item.id === Number(productId)).reduce((sum, item) => sum + item.quantity, 0);
    if (selectedProduct && inCart >= (selectedProduct.stock ?? 10)) { showToast("Stok produk tidak mencukupi."); return; }
    addToCart(productId, sizeSelect.value);
    button.textContent = "✓ Ditambahkan";
    button.classList.add("button-success");
    setTimeout(() => { button.innerHTML = "＋ Keranjang"; button.classList.remove("button-success"); }, 1200);
  });

  // jQuery digunakan untuk animasi ringan pada area katalog.
  if (window.jQuery) {
    $("#category-filter").on("change", function () {
      $(".catalog-card").stop(true, true).hide().fadeIn(220);
    });
  }
  renderProducts();
});
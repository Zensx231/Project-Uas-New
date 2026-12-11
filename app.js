const CART_KEY = "stepup_cart";
const ORDER_KEY = "stepup_last_order";
const SHIPPING_COST = 15000;

function formatRupiah(amount) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
}

function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
  catch (error) { return []; }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}

function updateCartCount() {
  const totalItems = getCart().reduce((sum, item) => sum + item.quantity, 0);
  document.querySelectorAll("[data-cart-count]").forEach(el => el.textContent = totalItems);
}

function addToCart(productId, size) {
  const product = products.find(item => item.id === Number(productId));
  if (!product || !size) return;
  const cart = getCart();
  const currentQuantity = cart.filter(item => item.id === product.id).reduce((sum, item) => sum + item.quantity, 0);
  if (currentQuantity >= (product.stock ?? 10)) { showToast("Stok produk tidak mencukupi."); return; }
  const existing = cart.find(item => item.id === product.id && item.size === Number(size));
  if (existing) existing.quantity += 1;
  else cart.push({ id: product.id, size: Number(size), quantity: 1 });
  saveCart(cart);
  showToast(`${product.name} ukuran ${size} ditambahkan ke keranjang.`);
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function productCard(product) {
  const favorite = (JSON.parse(localStorage.getItem("stepup_favorites") || "[]")).includes(product.id);
  return `
    <article class="product-card">
      <div class="product-image-wrap">
        ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ""}
        <img src="${product.image}" alt="${product.name}" loading="lazy">
        <span class="image-arrow">↗</span><button class="favorite-toggle ${favorite ? "is-favorite" : ""}" data-favorite="${product.id}" type="button" aria-label="Tambah ke favorit">♥</button>
      </div>
      <div class="product-info">
        <div class="product-meta"><span>${product.brand}</span><span>${product.category}</span></div>
        <h3>${product.name}</h3>
        <div class="product-bottom"><div><strong>${formatRupiah(product.price)}</strong>${product.oldPrice ? `<del>${formatRupiah(product.oldPrice)}</del>` : ""}</div>
          <a class="add-link" href="produk.html" aria-label="Pilih ${product.name}">＋</a>
        </div>
      </div>
    </article>`;
}

function setupMobileMenu() {
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".main-nav");
  if (!toggle || !nav) return;
  toggle.addEventListener("click", () => {
    const opened = nav.classList.toggle("nav-open");
    toggle.setAttribute("aria-expanded", String(opened));
  });
}

document.addEventListener("DOMContentLoaded", () => {
  updateCartCount();
  setupMobileMenu();
  document.body.addEventListener("click", event => {
    const favoriteButton = event.target.closest("[data-favorite]");
    if (!favoriteButton) return;
    const key = "stepup_favorites";
    let favorites = []; try { favorites = JSON.parse(localStorage.getItem(key)) || []; } catch (error) {}
    const id = Number(favoriteButton.dataset.favorite);
    if (favorites.includes(id)) favorites = favorites.filter(item => item !== id); else favorites.push(id);
    localStorage.setItem(key, JSON.stringify(favorites));
    favoriteButton.classList.toggle("is-favorite", favorites.includes(id));
    showToast(favorites.includes(id) ? "Produk ditambahkan ke favorit." : "Produk dihapus dari favorit.");
  });
});
// Fitur pelanggan StepUp: wishlist, profil, dan riwayat pesanan.
const FAVORITE_KEY = "stepup_favorites";
const HISTORY_KEY = "stepup_order_history";
const PROFILE_KEY = "stepup_customer_profile";

function readStore(key, fallback) {
  try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
  catch (error) { return fallback; }
}
function getFavorites() { return readStore(FAVORITE_KEY, []); }
function saveFavorites(items) { localStorage.setItem(FAVORITE_KEY, JSON.stringify(items)); }
function toggleFavorite(id) {
  const favorites = getFavorites();
  const index = favorites.indexOf(Number(id));
  if (index >= 0) favorites.splice(index, 1); else favorites.push(Number(id));
  saveFavorites(favorites);
  showToast(index >= 0 ? "Produk dihapus dari favorit." : "Produk ditambahkan ke favorit.");
  return index < 0;
}
function getOrderHistory() { return readStore(HISTORY_KEY, []); }
function saveOrderHistory(orders) { localStorage.setItem(HISTORY_KEY, JSON.stringify(orders)); }
function getProfile() { return readStore(PROFILE_KEY, null); }
function saveProfile(profile) { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); }
function updateOrderHistory(order) {
  const orders = getOrderHistory();
  orders.unshift(order);
  saveOrderHistory(orders);
}
function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

document.addEventListener("DOMContentLoaded", () => {
  // Halaman favorit pelanggan.
  const favoriteGrid = document.getElementById("favorite-products");
  if (favoriteGrid) {
    const favorites = getFavorites();
    const selected = products.filter(product => favorites.includes(product.id));
    favoriteGrid.innerHTML = selected.map(product => `
      <article class="product-card catalog-card">
        <div class="product-image-wrap"><img src="${product.image}" alt="${safeText(product.name)}"><button class="favorite-toggle is-favorite" data-favorite="${product.id}" aria-label="Hapus dari favorit">♥</button></div>
        <div class="product-info"><div class="product-meta"><span>${safeText(product.brand)}</span><span>${safeText(product.category)}</span></div><h3>${safeText(product.name)}</h3><p class="product-description">${safeText(product.description)}</p><div class="product-bottom"><strong>${formatRupiah(product.price)}</strong></div><div class="purchase-controls"><label class="size-select">Ukuran <select class="size-choice" data-size-for="${product.id}">${product.sizes.map(size => `<option value="${size}">${size}</option>`).join("")}</select></label><button class="button button-dark" data-fav-cart="${product.id}">＋ Keranjang</button></div></div>
      </article>`).join("");
    document.getElementById("favorites-empty")?.classList.toggle("hidden", selected.length > 0);
    favoriteGrid.addEventListener("click", event => {
      const remove = event.target.closest("[data-favorite]");
      const add = event.target.closest("[data-fav-cart]");
      if (remove) { event.stopPropagation(); toggleFavorite(remove.dataset.favorite); location.reload(); }
      if (add) { const id = Number(add.dataset.favCart); const size = favoriteGrid.querySelector(`[data-size-for="${id}"]`).value; addToCart(id, size); }
    });
  }

  // Halaman akun: profil sederhana dan riwayat berdasarkan email pelanggan.
  const profileForm = document.getElementById("profile-form");
  if (profileForm) {
    const profile = getProfile();
    if (profile) ["profile-name", "profile-email", "profile-phone", "profile-address"].forEach((id, i) => document.getElementById(id).value = [profile.name, profile.email, profile.phone, profile.address][i] || "");
    const renderHistory = () => {
      const email = document.getElementById("profile-email").value.trim().toLowerCase();
      const orders = getOrderHistory().filter(order => (order.email || "").toLowerCase() === email);
      const target = document.getElementById("customer-orders");
      target.innerHTML = orders.length ? orders.map(order => `<article class="feature-card order-history-card"><div class="feature-row"><strong>${safeText(order.code)}</strong><span class="status-pill">${safeText(order.status || "Menunggu konfirmasi")}</span></div><p class="muted">${safeText(order.date)}</p><div class="history-items">${order.items.map(item => `<span>${safeText(item.name)} · ukuran ${item.size} · ${item.quantity}x</span>`).join("")}</div><div class="feature-row"><span>Total pembayaran</span><strong>${formatRupiah(order.total)}</strong></div>${(!order.status || order.status === "Menunggu konfirmasi") ? `<button class="remove-button" type="button" data-cancel-order="${safeText(order.code)}">Batalkan pesanan</button>` : ""}</article>`).join("") : `<div class="empty-state"><h3>Belum ada riwayat pembelian</h3><p>Pesanan yang dibuat dengan alamat email ini akan muncul di sini.</p><a class="button button-dark" href="produk.html">Mulai belanja</a></div>`;
    };
    profileForm.addEventListener("submit", event => {
      event.preventDefault();
      const data = { name: document.getElementById("profile-name").value.trim(), email: document.getElementById("profile-email").value.trim().toLowerCase(), phone: document.getElementById("profile-phone").value.trim(), address: document.getElementById("profile-address").value.trim() };
      if (!data.name || !/^\S+@\S+\.\S+$/.test(data.email)) return showToast("Lengkapi nama dan email yang valid.");
      saveProfile(data); showToast("Profil berhasil disimpan."); renderHistory();
    });
    document.getElementById("profile-email").addEventListener("input", renderHistory);
    document.getElementById("customer-orders").addEventListener("click", event => {
      const cancel = event.target.closest("[data-cancel-order]"); if (!cancel) return;
      const orders = getOrderHistory(); const order = orders.find(item => item.code === cancel.dataset.cancelOrder);
      if (order && (!order.status || order.status === "Menunggu konfirmasi")) { order.status = "Dibatalkan"; saveOrderHistory(orders); renderHistory(); showToast("Pesanan berhasil dibatalkan (simulasi)."); }
    });
    renderHistory();
  }


});

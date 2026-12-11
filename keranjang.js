document.addEventListener("DOMContentLoaded", () => {
  const cartItems = document.getElementById("cart-items");
  const emptyCart = document.getElementById("empty-cart");
  const orderCard = document.getElementById("order-card");
  const checkoutButton = document.getElementById("checkout-button");
  const checkoutSection = document.getElementById("checkout-section");
  const checkoutForm = document.getElementById("checkout-form");
  const successSection = document.getElementById("success-section");

  let activeDiscount = 0;
  let activeVoucher = "";
  function cartDetails() {
    return getCart().map(cartItem => {
      const product = products.find(item => item.id === cartItem.id);
      return product ? { ...product, size: cartItem.size, quantity: cartItem.quantity } : null;
    }).filter(Boolean);
  }

  function renderCart() {
    const cart = cartDetails();
    const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    cartItems.innerHTML = cart.map(item => `
      <article class="cart-item">
        <img src="${item.image}" alt="${item.name}">
        <div class="cart-item-detail"><span class="product-meta">${item.brand}</span><h3>${item.name}</h3><p>Ukuran: <strong>${item.size}</strong></p><strong>${formatRupiah(item.price)}</strong></div>
        <div class="cart-item-actions">
          <div class="quantity-control"><button type="button" data-action="decrease" data-id="${item.id}" data-size="${item.size}" aria-label="Kurangi jumlah">−</button><span>${item.quantity}</span><button type="button" data-action="increase" data-id="${item.id}" data-size="${item.size}" aria-label="Tambah jumlah">＋</button></div>
          <button class="remove-button" type="button" data-action="remove" data-id="${item.id}" data-size="${item.size}">Hapus</button>
        </div>
      </article>`).join("");

    emptyCart.classList.toggle("hidden", cart.length !== 0);
    orderCard.classList.toggle("muted-card", cart.length === 0);
    checkoutButton.disabled = cart.length === 0;
    document.getElementById("summary-qty").textContent = `${totalQuantity} item`;
    document.getElementById("summary-subtotal").textContent = formatRupiah(subtotal);
    const discount = activeVoucher === "STEPUP10" ? Math.round(subtotal * 0.10) : 0;
    activeDiscount = discount;
    document.getElementById("summary-discount").textContent = formatRupiah(discount);
    document.getElementById("summary-total").textContent = formatRupiah(cart.length ? subtotal + SHIPPING_COST - discount : 0);
  }

  cartItems.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = Number(button.dataset.id);
    const size = Number(button.dataset.size);
    let cart = getCart();
    const item = cart.find(entry => entry.id === id && entry.size === size);
    if (!item) return;

    if (button.dataset.action === "increase") {
      const product = products.find(entry => entry.id === id);
      const totalForProduct = cart.filter(entry => entry.id === id).reduce((sum, entry) => sum + entry.quantity, 0);
      if (product && totalForProduct >= (product.stock ?? 10)) { showToast("Stok produk tidak mencukupi."); return; }
      item.quantity += 1;
    }
    if (button.dataset.action === "decrease") item.quantity -= 1;
    if (button.dataset.action === "remove" || item.quantity <= 0) cart = cart.filter(entry => !(entry.id === id && entry.size === size));
    saveCart(cart);
    renderCart();
  });

  document.getElementById("apply-voucher")?.addEventListener("click", () => {
    const code = document.getElementById("voucher-code").value.trim().toUpperCase();
    const subtotal = cartDetails().reduce((sum, item) => sum + item.price * item.quantity, 0);
    if (code === "STEPUP10" && subtotal > 0) { activeDiscount = Math.round(subtotal * 0.10); activeVoucher = code; document.getElementById("voucher-message").textContent = "Voucher berhasil digunakan: diskon 10%."; }
    else { activeDiscount = 0; activeVoucher = ""; document.getElementById("voucher-message").textContent = "Kode voucher tidak valid atau keranjang kosong."; }
    renderCart();
  });

  checkoutButton.addEventListener("click", () => {
    if (getCart().length === 0) return;
    checkoutSection.classList.remove("hidden");
    checkoutSection.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  function setError(id, message) { document.getElementById(id).textContent = message; }
  checkoutForm.addEventListener("submit", event => {
    event.preventDefault();
    const name = document.getElementById("customer-name").value.trim();
    const email = document.getElementById("customer-email").value.trim().toLowerCase();
    const phone = document.getElementById("customer-phone").value.trim();
    const address = document.getElementById("customer-address").value.trim();
    const payment = document.getElementById("payment-method").value;
    let valid = true;

    setError("name-error", ""); setError("email-error", ""); setError("phone-error", ""); setError("address-error", ""); setError("payment-error", "");
    if (name.length < 3) { setError("name-error", "Nama minimal 3 karakter."); valid = false; }
    if (!/^\S+@\S+\.\S+$/.test(email)) { setError("email-error", "Masukkan alamat email yang valid."); valid = false; }
    if (!/^08[0-9]{8,11}$/.test(phone)) { setError("phone-error", "Gunakan nomor Indonesia yang diawali 08 (10–13 digit)."); valid = false; }
    if (address.length < 10) { setError("address-error", "Alamat minimal 10 karakter."); valid = false; }
    if (!payment) { setError("payment-error", "Silakan pilih metode pembayaran."); valid = false; }
    if (!valid) return;

    const items = cartDetails();
    const productIds = [...new Set(items.map(item => item.id))];
    const stockProblem = productIds.map(id => ({ product: products.find(product => product.id === id), quantity: items.filter(item => item.id === id).reduce((sum, item) => sum + item.quantity, 0) })).find(entry => entry.product && entry.quantity > (entry.product.stock ?? 10));
    if (stockProblem) { showToast(`Stok ${stockProblem.product.name} tidak mencukupi.`); return; }
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discount = Math.min(activeDiscount, subtotal);
    const order = { code: `STP-${Date.now().toString().slice(-7)}`, name, email, phone, address, payment, voucher: activeVoucher, items, subtotal, shipping: SHIPPING_COST, discount, total: subtotal + SHIPPING_COST - discount, status: "Menunggu konfirmasi", date: new Date().toLocaleString("id-ID") };
    localStorage.setItem(ORDER_KEY, JSON.stringify(order));
    const history = JSON.parse(localStorage.getItem("stepup_order_history") || "[]");
    history.unshift(order);
    localStorage.setItem("stepup_order_history", JSON.stringify(history));
    localStorage.setItem("stepup_customer_profile", JSON.stringify({ name, email, phone, address }));
    // Kurangi stok setelah pesanan berhasil dibuat dalam simulasi.
    items.forEach(item => { const product = products.find(entry => entry.id === item.id); if (product) product.stock = Math.max(0, (product.stock ?? 10) - item.quantity); });
    localStorage.setItem("stepup_products", JSON.stringify(products));
    localStorage.removeItem(CART_KEY);
    renderReceipt(order);
  });

  function renderReceipt(order) {
    document.querySelector(".cart-layout").classList.add("hidden");
    checkoutSection.classList.add("hidden");
    successSection.classList.remove("hidden");
    document.getElementById("receipt-content").innerHTML = `
      <div class="receipt-top"><span>Nomor pesanan</span><strong>${order.code}</strong></div>
      <div class="receipt-top"><span>Nama penerima</span><strong>${order.name}</strong></div>
      <div class="receipt-top"><span>Email</span><strong>${order.email}</strong></div>
      <div class="receipt-top"><span>Nomor telepon</span><strong>${order.phone}</strong></div>
      <div class="receipt-top"><span>Alamat</span><strong>${order.address}</strong></div>
      <div class="receipt-top"><span>Pembayaran</span><strong>${order.payment}</strong></div>
      <hr>
      ${order.items.map(item => `<div class="receipt-top"><span>${item.name} · ${item.size} · ${item.quantity}x</span><strong>${formatRupiah(item.price * item.quantity)}</strong></div>`).join("")}
      <hr><div class="receipt-top"><span>Subtotal</span><strong>${formatRupiah(order.subtotal)}</strong></div>
      <div class="receipt-top"><span>Ongkos kirim</span><strong>${formatRupiah(order.shipping)}</strong></div>
      <div class="receipt-top"><span>Diskon ${order.voucher ? `(${order.voucher})` : ""}</span><strong>-${formatRupiah(order.discount || 0)}</strong></div>
      <div class="receipt-total"><span>Total pembayaran</span><strong>${formatRupiah(order.total)}</strong></div>
      <p class="receipt-date">Dibuat pada ${order.date}. Status: Menunggu konfirmasi (simulasi).</p>`;
    updateCartCount();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  renderCart();
});
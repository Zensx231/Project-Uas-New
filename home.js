// Looping digunakan untuk menampilkan beberapa produk unggulan.
document.addEventListener("DOMContentLoaded", () => {
  const featured = document.getElementById("featured-products");
  if (featured) featured.innerHTML = products.slice(0, 4).map(productCard).join("");
});
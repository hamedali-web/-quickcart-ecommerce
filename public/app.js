const grid = document.getElementById("product-grid");
const drawer = document.getElementById("cart-drawer");
const overlay = document.getElementById("overlay");
const cartItemsEl = document.getElementById("cart-items");
const cartCountEl = document.getElementById("cart-count");
const cartTotalEl = document.getElementById("cart-total");
const messageEl = document.getElementById("payment-message");
let products = [];
let cart = JSON.parse(localStorage.getItem("quickcart-cart") || "[]");

const money = n => "₹" + Number(n).toLocaleString("en-IN");
const saveCart = () => localStorage.setItem("quickcart-cart", JSON.stringify(cart));

async function loadProducts() {
  try {
    const response = await fetch("/api/products");
    if (!response.ok) throw new Error("Could not load products");
    products = await response.json();
    renderProducts();
    renderCart();
  } catch (err) {
    grid.innerHTML = "<p>Products could not be loaded. Please refresh the page.</p>";
  }
}
function renderProducts() {
  grid.innerHTML = products.map(p => `
    <article class="product-card">
      <div class="product-visual">${p.emoji}</div>
      <p class="product-category">${p.category.toUpperCase()}</p>
      <h3>${p.name}</h3><p class="product-description">${p.description}</p>
      <div class="product-bottom"><span class="price">${money(p.price)}</span>
      <button class="add-button" data-add="${p.id}">+ Add</button></div>
    </article>`).join("");
}
function addToCart(id) {
  const item = cart.find(x => x.id === id);
  if (item) item.quantity = Math.min(10, item.quantity + 1);
  else cart.push({ id, quantity: 1 });
  saveCart(); renderCart(); showToast("Added to your cart");
}
function changeQty(id, delta) {
  const item = cart.find(x => x.id === id);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) cart = cart.filter(x => x.id !== id);
  if (item.quantity > 10) item.quantity = 10;
  saveCart(); renderCart();
}
function renderCart() {
  const count = cart.reduce((sum, x) => sum + x.quantity, 0);
  const total = cart.reduce((sum, x) => {
    const p = products.find(p => p.id === x.id);
    return sum + (p ? p.price * x.quantity : 0);
  }, 0);
  cartCountEl.textContent = count;
  cartTotalEl.textContent = money(total);
  if (!cart.length) {
    cartItemsEl.innerHTML = '<p class="empty-cart">Your cart is empty.</p>';
    return;
  }
  cartItemsEl.innerHTML = cart.map(x => {
    const p = products.find(p => p.id === x.id);
    if (!p) return "";
    return `<div class="cart-row"><div class="cart-emoji">${p.emoji}</div>
      <div><h4>${p.name}</h4><p>${money(p.price)} each</p>
      <div class="qty"><button data-minus="${p.id}">−</button><span>${x.quantity}</span><button data-plus="${p.id}">+</button></div></div>
      <button class="remove" data-remove="${p.id}">Remove</button></div>`;
  }).join("");
}
function openCart() { drawer.classList.add("open"); overlay.classList.add("show"); }
function closeCart() { drawer.classList.remove("open"); overlay.classList.remove("show"); }
function showToast(text) {
  const toast = document.getElementById("toast");
  toast.textContent = text; toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1800);
}

grid.addEventListener("click", e => {
  const btn = e.target.closest("[data-add]");
  if (btn) addToCart(Number(btn.dataset.add));
});
cartItemsEl.addEventListener("click", e => {
  const el = e.target;
  if (el.dataset.plus) changeQty(Number(el.dataset.plus), 1);
  if (el.dataset.minus) changeQty(Number(el.dataset.minus), -1);
  if (el.dataset.remove) { cart = cart.filter(x => x.id !== Number(el.dataset.remove)); saveCart(); renderCart(); }
});
document.getElementById("cart-toggle").addEventListener("click", openCart);
document.getElementById("cart-close").addEventListener("click", closeCart);
overlay.addEventListener("click", closeCart);

document.getElementById("checkout-button").addEventListener("click", async () => {
  messageEl.textContent = "";
  if (!cart.length) { messageEl.textContent = "Add a product before checkout."; return; }
  const button = document.getElementById("checkout-button");
  button.disabled = true; button.textContent = "Preparing secure checkout…";
  try {
    const response = await fetch("/api/create-order", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: cart })
    });
    const order = await response.json();
    if (!response.ok) throw new Error(order.error || "Unable to start payment.");
    if (!window.Razorpay) throw new Error("Razorpay Checkout did not load. Check your internet connection.");

    const options = {
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: "QuickCart",
      description: "Shopping cart payment",
      order_id: order.orderId,
      theme: { color: "#243b32" },
      handler: async function (result) {
        const verifyResponse = await fetch("/api/verify-payment", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(result)
        });
        const verification = await verifyResponse.json();
        if (verifyResponse.ok && verification.success) {
          cart = []; saveCart(); renderCart();
          messageEl.style.color = "#287a36";
          messageEl.textContent = "Payment successful and verified. Payment ID: " + verification.paymentId;
          showToast("Thank you for your order!");
        } else {
          messageEl.textContent = verification.error || "Payment verification failed. Contact support before retrying.";
        }
      },
      modal: { ondismiss: function () { messageEl.textContent = "Checkout closed. Your cart is still saved."; } }
    };
    const checkout = new Razorpay(options);
    checkout.on("payment.failed", event => {
      messageEl.textContent = event.error.description || "Payment failed. Please try again.";
    });
    checkout.open();
  } catch (error) {
    messageEl.textContent = error.message;
  } finally {
    button.disabled = false; button.textContent = "Proceed to payment →";
  }
});

loadProducts();

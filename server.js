require("dotenv").config();
const express = require("express");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const products = [
  { id: 1, name: "Classic Sneakers", price: 1499, category: "Fashion", emoji: "👟", description: "Everyday comfort and style." },
  { id: 2, name: "Wireless Headphones", price: 2199, category: "Electronics", emoji: "🎧", description: "Enjoy your favourite music." },
  { id: 3, name: "Smart Watch", price: 1899, category: "Electronics", emoji: "⌚", description: "A smarter way to track your day." },
  { id: 4, name: "Travel Backpack", price: 999, category: "Accessories", emoji: "🎒", description: "Roomy, durable and lightweight." },
  { id: 5, name: "Coffee Mug", price: 299, category: "Home", emoji: "☕", description: "A simple mug for daily coffee." },
  { id: 6, name: "Sunglasses", price: 799, category: "Fashion", emoji: "🕶️", description: "A clean look for sunny days." }
];

app.get("/api/products", (req, res) => res.json(products));

function getGateway() {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET ||
      RAZORPAY_KEY_ID.includes("your_key") || RAZORPAY_KEY_SECRET === "your_test_key_secret") {
    throw new Error("Add your Razorpay test keys to the .env file first.");
  }
  return new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET });
}

app.post("/api/create-order", async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Your cart is empty." });
    }

    // Recalculate the total using server-side prices; never trust prices from the browser.
    let total = 0;
    for (const item of items) {
      const product = products.find(p => p.id === Number(item.id));
      const quantity = Number(item.quantity);
      if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
        return res.status(400).json({ error: "Invalid product or quantity." });
      }
      total += product.price * quantity;
    }
    if (total < 1 || total > 500000) {
      return res.status(400).json({ error: "Order amount is outside the allowed range." });
    }

    const gateway = getGateway();
    const order = await gateway.orders.create({
      amount: total * 100,
      currency: "INR",
      receipt: `qc_${Date.now()}`
    });
    res.json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: process.env.RAZORPAY_KEY_ID });
  } catch (error) {
    console.error("Create order error:", error.message);
    res.status(500).json({ error: error.message || "Could not create payment order." });
  }
});

app.post("/api/verify-payment", (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ success: false, error: "Missing payment details." });
  }
  try {
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) throw new Error("Payment secret is not configured.");
    const expected = crypto.createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");
    const a = Buffer.from(expected);
    const b = Buffer.from(razorpay_signature);
    const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    if (!valid) return res.status(400).json({ success: false, error: "Payment signature verification failed." });
    res.json({ success: true, paymentId: razorpay_payment_id, message: "Payment verified successfully." });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`QuickCart running at http://localhost:${port}`));

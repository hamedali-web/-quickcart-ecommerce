# QuickCart — Simple full-stack ecommerce demo

A responsive storefront with a Node.js + Express backend, product API, shopping cart, and Razorpay Standard Checkout.

## Technology
- Frontend: HTML, CSS, vanilla JavaScript
- Backend: Node.js + Express
- Payment gateway: Razorpay (test mode first)

## Requirements
- Node.js installed
- Internet connection for Google Fonts and Razorpay Checkout
- Razorpay account to create test API keys

## Run locally
1. Extract the ZIP and open this folder in VS Code.
2. Open a terminal in this folder.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Copy `.env.example` to a new file named `.env`.
5. In `.env`, add your Razorpay **Test Mode** Key ID and Key Secret:
   ```env
   PORT=3000
   RAZORPAY_KEY_ID=rzp_test_xxxxxxxxx
   RAZORPAY_KEY_SECRET=your_actual_test_secret
   ```
6. Start the server:
   ```bash
   npm start
   ```
7. Open `http://localhost:3000` in your browser.

## Configure Razorpay
1. Create/sign in to your Razorpay account.
2. Open the Razorpay Dashboard and switch to **Test Mode**.
3. Generate API keys and copy the Key ID and Key Secret into `.env`.
4. Restart the Node server after changing `.env`.
5. Add products to the cart and click **Proceed to payment**. Use Razorpay's test payment details from its official documentation/dashboard.

Official guide: https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/

## Important security notes
- The backend calculates prices from its own product catalogue; it does not trust browser-submitted prices.
- The backend verifies the Razorpay payment signature before reporting success.
- Never put `RAZORPAY_KEY_SECRET` in frontend JavaScript or commit `.env` to Git.
- Test mode does not move real money. Real payments require Razorpay account activation/KYC and Live Mode keys.
- This is a learning/demo project. It does not include a persistent database, user accounts, stock management, order history, shipping, refunds, or production webhook handling. Add these before using it for a real business.

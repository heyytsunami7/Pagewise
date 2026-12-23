// import { confirmPayment, startCheckout } from "@/api/checkout";
// import { loadRazorpay } from "@/utils/loadRazorpay";

/**
 * Pay for the cart: ask the server to start the order, open Razorpay's payment window, and when
 * the shopper has paid, have the server check it.
 *   const order = await payForCart({ name, phone, line1, city, state, pincode });
 * Resolves with the paid order ({ orderNumber, status: "paid", items, totals, ... }), or with null
 * if the shopper closed the window without paying. Rejects with the server's ApiError (empty
 * cart, a book sold out, payments not set up, a payment that does not check out) or with an Error
 * if the payment script cannot load; the caller shows the message.
 */
// Payments are switched off for now. Remove the stub and uncomment the block below to bring Razorpay back.
export async function payForCart() {
    throw new Error("Payments are switched off for now.");
}

// export async function payForCart(address) {
//     const started = await startCheckout(address);
//     const Razorpay = await loadRazorpay();
//
//     return new Promise((resolve, reject) => {
//         let confirming = false;
//         const payment = new Razorpay({
//             key: started.keyId,
//             order_id: started.razorpayOrderId,
//             amount: started.amountPaise,
//             currency: started.currency,
//             name: "Pagewise",
//             description: `Order ${started.orderNumber}`,
//             prefill: { name: address.name, contact: address.phone },
//             theme: { color: "#ff5a36" },
//             handler(response) {
//                 confirming = true;
//                 confirmPayment(response).then(({ order }) => resolve(order), reject);
//             },
//             modal: {
//                 // closing the window after paying must not beat the server's answer
//                 ondismiss: () => !confirming && resolve(null),
//             },
//         });
//         payment.open();
//     });
// }

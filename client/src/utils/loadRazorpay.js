export const RAZORPAY_SRC = "https://checkout.razorpay.com/v1/checkout.js";

let loading = null;

/**
 * Loads Razorpay's payment-window script (once, only when somebody is about to pay) and resolves
 * with its Razorpay constructor: new Razorpay({ key, order_id, handler, ... }).open().
 * If the script cannot be loaded (offline, blocked) it rejects with a message fit to show, and
 * the next call tries again.
 */
export function loadRazorpay() {
    if (window.Razorpay) return Promise.resolve(window.Razorpay);
    if (!loading) {
        loading = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            const fail = () => {
                script.remove();
                loading = null;
                reject(new Error("Could not load the payment window. Check your connection and try again."));
            };
            script.src = RAZORPAY_SRC;
            script.async = true;
            script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : fail());
            script.onerror = fail;
            document.head.appendChild(script);
        });
    }
    return loading;
}
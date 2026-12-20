import { FREE_SHIPPING_THRESHOLD_PAISE, SHIPPING_FLAT_PAISE } from "@/constants";
import { formatPrice } from "@/utils/formatPrice";

// Where to reach the project: this is a portfolio shop with no support inbox.
export const ISSUES_URL = "https://github.com/heyytsunami7/Mern-Book-Store/issues";

// The words of the three help pages (footer: Shipping, Returns, Contact us). Each page has a title,
// an intro and sections of { heading, text }.
export const HELP_PAGES = {
    shipping: {
        title: "Shipping",
        intro: "What it costs and when it arrives.",
        sections: [
            {
                heading: "Cost",
                text: `Shipping is free on orders over ${formatPrice(FREE_SHIPPING_THRESHOLD_PAISE)}. Below that it is a flat ${formatPrice(SHIPPING_FLAT_PAISE)}. The cart shows how much more you need for free shipping.`,
            },
            {
                heading: "Delivery",
                text: "Each book on your library card has a delivery date 2 to 4 days after you pay. You can follow an order under My orders: it is marked Shipped, then Delivered.",
            },
            {
                heading: "This is a demo store",
                text: "Orders are real records, but no parcel is posted, and payments run in Razorpay test mode, so no money is taken.",
            },
        ],
    },
    returns: {
        title: "Returns",
        intro: "Changed your mind, or it arrived damaged?",
        sections: [
            {
                heading: "7-day window",
                text: "You can send a book back within 7 days of delivery if it arrived damaged or is not the book you ordered.",
            },
            {
                heading: "Refunds",
                text: "Refunds go back to the way you paid. If we could not hold your books while your payment went through, you are refunded in full.",
            },
            {
                heading: "This is a demo store",
                text: "Nothing is really shipped, so there is nothing to send back, and no real money is ever taken.",
            },
        ],
    },
    contact: {
        title: "Contact us",
        intro: "A question, a bug, or a book we should stock.",
        sections: [
            {
                heading: "Write to us",
                text: "Pagewise is a small open project. The best way to reach us is to open an issue on GitHub.",
            },
        ],
    },
};

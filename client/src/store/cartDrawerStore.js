import { create } from "zustand";

// Whether the cart drawer is open. The navbar's cart button opens it; the drawer closes itself.
export const useCartDrawer = create((set) => ({
    open: false,
    show: () => set({ open: true }),
    hide: () => set({ open: false }),
}));
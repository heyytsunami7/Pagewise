import { useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";

// Keeps the cart store in step with the login: load the cart when someone logs in (or the page
// opens with them logged in), empty it when they log out. Use it once, in the app's frame.
export function useCartSync() {
    const uid = useAuthStore((state) => state.user?.uid ?? null);
    useEffect(() => {
        const { load, reset } = useCartStore.getState();
        if (uid) load();
        else reset();
    }, [uid]);
}
import { Link } from "react-router-dom";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuthStore } from "@/store/authStore";

// The first admin page: a welcome and the sections to go to. Later it gets the shop's numbers.
export default function AdminHome() {
    usePageTitle("Admin");
    const user = useAuthStore((state) => state.user);
    const name = user?.displayName || user?.email || "admin";

    return (
        <div>
            <h1 className="font-display text-[clamp(32px,4vw,48px)] font-black leading-none tracking-[-.03em]">Welcome, {name}</h1>
            <p className="mt-3 max-w-[56ch] font-serif text-lg italic text-mute">Look after the shelves: add books, change prices and stock, and bring archived books back.</p>
            <div className="mt-8 grid grid-cols-2 gap-5 lt700:grid-cols-1">
                <Link
                    to="/admin/books"
                    className="block border-2.5 border-ink bg-peach p-6 text-k transition-[transform,box-shadow] duration-[120ms] hover:-translate-x-1 hover:-translate-y-1 hover:shadow-hard-lg motion-reduce:transition-none"
                >
                    <strong className="block font-display text-3xl font-black uppercase leading-none">Books</strong>
                    <span className="mt-2 block font-mono text-[12.5px] font-bold leading-[normal]">Search, edit, archive &rarr;</span>
                </Link>
                <Link
                    to="/admin/orders"
                    className="block border-2.5 border-ink bg-acc p-6 text-k transition-[transform,box-shadow] duration-[120ms] hover:-translate-x-1 hover:-translate-y-1 hover:shadow-hard-lg motion-reduce:transition-none"
                >
                    <strong className="block font-display text-3xl font-black uppercase leading-none">Orders</strong>
                    <span className="mt-2 block font-mono text-[12.5px] font-bold leading-[normal]">Ship and deliver &rarr;</span>
                </Link>
            </div>
        </div>
    );
}
import CategoryTiles from "@/home/CategoryTiles";
import Hero from "@/home/Hero";
import TrendingRow from "@/home/TrendingRow";
import TrustStrip from "@/home/TrustStrip";
import { useFetch } from "@/hooks/useFetch";
import { usePageTitle } from "@/hooks/usePageTitle";

// The home page. More sections are added under the category tiles as they are built.
export default function Home() {
    usePageTitle();
    // one request for the shop's real numbers, shared by the sections that quote them
    const { data: stats } = useFetch("/stats");

    return (
        <>
            <Hero stats={stats} />
            <TrustStrip stats={stats} />
            <TrendingRow />
            <CategoryTiles />
        </>
    );
}
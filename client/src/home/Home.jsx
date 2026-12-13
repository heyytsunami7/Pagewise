import Hero from "@/home/Hero";
import { usePageTitle } from "@/hooks/usePageTitle";

// The home page. More sections are added under the hero as they are built.
export default function Home() {
    usePageTitle();
    return <Hero />;
}
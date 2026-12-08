import { Toaster as HotToaster } from "react-hot-toast";

// The pop-up messages ("Logged in", "Book deleted"): a small black ticket with a cream border and
// an orange hard shadow, tilted a little (the Pagewise login prototype's toast).
// Use it once, near the top of the app, and call toast.success("...") from react-hot-toast anywhere.
export default function Toaster() {
    return (
        <HotToaster
            position="bottom-center"
            toastOptions={{
                duration: 2800,
                style: {
                    background: "#0b0b0b",
                    color: "#fffdf6",
                    border: "2.5px solid #fffdf6",
                    borderRadius: 12,
                    padding: "12px 18px",
                    fontFamily: '"DM Sans Variable", system-ui, sans-serif',
                    fontSize: 14.5,
                    fontWeight: 600,
                    boxShadow: "5px 5px 0 #ff5a36",
                    rotate: "-1deg", // not transform: the toast's slide-in animation would overwrite that
                    maxWidth: "calc(100vw - 32px)",
                },
                success: { iconTheme: { primary: "#ff5a36", secondary: "#0b0b0b" } },
                error: { iconTheme: { primary: "#ff7a58", secondary: "#0b0b0b" } },
            }}
        />
    );
}
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import AuthShell from "@/components/auth/AuthShell";
import BorrowerCard from "@/components/auth/BorrowerCard";
import AuthField from "@/components/auth/AuthField";
import PasswordField from "@/components/auth/PasswordField";
import { DemoTicket, GoogleButton, GuestLink, OrDivider } from "@/components/auth/AuthParts";
import { Button } from "@/components/ui/button";
import ErrorState from "@/components/ui/error-state";
import { usePageTitle } from "@/hooks/usePageTitle";
import { loginSchema } from "@/schemas/auth";
import { useAuthStore } from "@/store/authStore";
import { validateForm } from "@/utils/validateForm";

// An optional shared demo account (a normal, non-admin user). The ticket shows only when both are set.
const DEMO_EMAIL = import.meta.env.VITE_DEMO_EMAIL;
const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD;

// The login page: the borrower's card (Login v8). A good login stamps the card, then goes back
// to the page the visitor came from.
export default function Login() {
  usePageTitle("Log in");
  const login = useAuthStore((state) => state.login);
  const loginWithGoogle = useAuthStore((state) => state.loginWithGoogle);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";
  const form = useRef(null);
  const [errors, setErrors] = useState({});
  const [general, setGeneral] = useState("");
  const [busy, setBusy] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [doneAs, setDoneAs] = useState(""); // who just logged in

  // let the stamp land before the page changes
  useEffect(() => {
    if (!doneAs) return undefined;
    const timer = setTimeout(() => navigate(from, { replace: true }), 900);
    return () => clearTimeout(timer);
  }, [doneAs, navigate, from]);

  const fail = (message) => {
    setGeneral(message);
    setShaking(true);
  };

  async function signIn(email, password) {
    setBusy(true);
    try {
      await login(email, password);
      toast.success("Logged in");
      setDoneAs(email);
    } catch {
      fail("That email and password don't match. Try again.");
      setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    if (busy) return;
    setGeneral("");
    const { data, errors: found } = validateForm(loginSchema, Object.fromEntries(new FormData(form.current)));
    setErrors(found || {});
    if (found) {
      setShaking(true);
      form.current.elements[Object.keys(found)[0]]?.focus();
      return;
    }
    signIn(data.email, data.password);
  }

  async function google() {
    setGeneral("");
    setBusy(true);
    try {
      await loginWithGoogle();
      toast.success("Logged in");
      setDoneAs("Google");
    } catch (error) {
      fail(error.message || "Google sign-in did not work. Try again.");
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title={<>Welcome back, <em className="wavy-hero">reader.</em></>}
      lede="Log in to check out, track your orders and pick up where you left off."
      note="your shelf missed you"
    >
      <BorrowerCard
        title="Log in"
        titleId="login-title"
        sub="Sign the card to borrow, buy and keep your list."
        stamp="Welcome back"
        stamped={Boolean(doneAs)}
        shake={shaking}
        onShakeEnd={() => setShaking(false)}
      >
        <form ref={form} onSubmit={submit} noValidate aria-labelledby="login-title">
          <AuthField id="email" name="email" label="Email address" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" error={errors.email} onChange={() => setGeneral("")} />
          <PasswordField id="password" name="password" label="Password" autoComplete="current-password" placeholder="••••••••" error={errors.password} onChange={() => setGeneral("")} />
          {general && <ErrorState title="Not stamped" message={general} className="mx-0 mb-[18px] mt-1 max-w-none dark:bg-white/40" />}
          <p className="mb-5 mt-1 font-sans text-[15px] leading-[1.5]">
            If you don&apos;t have an account, please{" "}
            <Link to="/sign-up" state={location.state} className="border-b-2 border-current font-bold hover:text-[#b3311a]">
              sign up here
            </Link>
            .
          </p>
          <Button type="submit" aria-busy={busy} className="w-full">
            {doneAs ? "Stamped ✓" : busy ? "Checking the card…" : <>Log in &rarr;</>}
          </Button>
          <p role="status" className={doneAs ? "mt-2 font-sans text-[15px] font-semibold leading-[1.45]" : "sr-only"}>
            {doneAs && `Logged in as ${doneAs}. Taking you back to the shop…`}
          </p>
        </form>

        <OrDivider />
        <div className="grid gap-3">
          {DEMO_EMAIL && DEMO_PASSWORD && <DemoTicket disabled={busy} onClick={() => signIn(DEMO_EMAIL, DEMO_PASSWORD)} />}
          <GoogleButton disabled={busy} onClick={google} />
        </div>
        <GuestLink />
      </BorrowerCard>
    </AuthShell>
  );
}
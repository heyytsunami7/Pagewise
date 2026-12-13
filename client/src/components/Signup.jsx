import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import AuthShell from "@/components/auth/AuthShell";
import BorrowerCard from "@/components/auth/BorrowerCard";
import AuthField from "@/components/auth/AuthField";
import PasswordField from "@/components/auth/PasswordField";
import { GoogleButton, GuestLink, OrDivider } from "@/components/auth/AuthParts";
import { Button } from "@/components/ui/button";
import ErrorState from "@/components/ui/error-state";
import { usePageTitle } from "@/hooks/usePageTitle";
import { signupSchema } from "@/schemas/auth";
import { useAuthStore } from "@/store/authStore";
import { validateForm } from "@/utils/validateForm";

// What to tell the visitor when Firebase refuses the sign-up. Anything else shows Firebase's own words.
function signupProblem(error) {
  if (error?.code === "auth/email-already-in-use") return "That email already has a card. Log in instead.";
  if (error?.code === "auth/weak-password") return "Choose a stronger password.";
  return error?.message || "We couldn't make your card. Try again.";
}

// The sign-up page: a blank borrower's card (derived from Login v8). A good sign-up stamps the
// card, then goes back to the page the visitor came from.
export default function Signup() {
  usePageTitle("Sign up");
  const signup = useAuthStore((state) => state.signup);
  const loginWithGoogle = useAuthStore((state) => state.loginWithGoogle);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";
  const form = useRef(null);
  const [errors, setErrors] = useState({});
  const [general, setGeneral] = useState("");
  const [busy, setBusy] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [doneAs, setDoneAs] = useState("");

  useEffect(() => {
    if (!doneAs) return undefined;
    const timer = setTimeout(() => navigate(from, { replace: true }), 900);
    return () => clearTimeout(timer);
  }, [doneAs, navigate, from]);

  const fail = (message) => {
    setGeneral(message);
    setShaking(true);
    setBusy(false);
  };

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setGeneral("");
    const { data, errors: found } = validateForm(signupSchema, Object.fromEntries(new FormData(form.current)));
    setErrors(found || {});
    if (found) {
      setShaking(true);
      form.current.elements[Object.keys(found)[0]]?.focus();
      return;
    }
    setBusy(true);
    try {
      await signup(data.email, data.password);
      toast.success("Account created");
      setDoneAs(data.email);
    } catch (error) {
      fail(signupProblem(error));
    }
  }

  async function google() {
    setGeneral("");
    setBusy(true);
    try {
      await loginWithGoogle();
      toast.success("Logged in");
      setDoneAs("Google");
    } catch (error) {
      fail(signupProblem(error));
    }
  }

  return (
    <AuthShell
      title={<>Take a card, <em className="wavy-hero">reader.</em></>}
      lede="Make an account to check out, track your orders and keep your place on the shelf."
      note="it only takes a minute"
    >
      <BorrowerCard
        title="Sign up"
        titleId="signup-title"
        sub="Fill in the card to borrow, buy and keep your list."
        stamp="Card issued"
        stamped={Boolean(doneAs)}
        shake={shaking}
        onShakeEnd={() => setShaking(false)}
      >
        <form ref={form} onSubmit={submit} noValidate aria-labelledby="signup-title">
          <AuthField id="email" name="email" label="Email address" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" error={errors.email} onChange={() => setGeneral("")} />
          <PasswordField id="password" name="password" label="Password (6 or more characters)" autoComplete="new-password" placeholder="••••••••" error={errors.password} onChange={() => setGeneral("")} />
          {general && <ErrorState title="Not stamped" message={general} className="mx-0 mb-[18px] mt-1 max-w-none dark:bg-white/40" />}
          <p className="mb-5 mt-1 font-sans text-[15px] leading-[1.5]">
            Already have a card?{" "}
            <Link to="/login" state={location.state} className="border-b-2 border-current font-bold hover:text-[#b3311a]">
              Log in here
            </Link>
            .
          </p>
          <Button type="submit" aria-busy={busy} className="w-full">
            {doneAs ? "Stamped ✓" : busy ? "Making your card…" : <>Sign up &rarr;</>}
          </Button>
          <p role="status" className={doneAs ? "mt-2 font-sans text-[15px] font-semibold leading-[1.45]" : "sr-only"}>
            {doneAs && `Account created for ${doneAs}. Taking you back to the shop…`}
          </p>
        </form>

        <OrDivider />
        <GoogleButton disabled={busy} onClick={google} />
        <GuestLink />
      </BorrowerCard>
    </AuthShell>
  );
}
"use client";
import { useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { LEGAL_VERSION } from "@/lib/legal-policy";

export function hasPurchasedAccess(products: string[], product: "editor" | "full") {
  return products.includes(product);
}

export function usePurchaseAccess(session: Session | null) {
  const [access, setAccess] = useState<{ enabled: boolean; products: string[] } | null>(null);
  const [error, setError] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [checkoutProduct, setCheckoutProduct] = useState<"editor" | "full">("full");
  useEffect(() => {
    let cancelled = false;
    setAccess(null);
    const check = () => fetch("/api/billing/access", { headers: session ? { Authorization: "Bearer " + session.access_token } : {}, cache: "no-store" })
      .then(async response => {
        if (!response.ok) {
          const body = await response.json().catch(() => null) as { error?: string } | null;
          throw new Error(body?.error === "Purchase access is not configured."
            ? "Game access is temporarily unavailable while purchase setup is completed. Please try again later."
            : "Could not verify access. Please reload and try again.");
        }
        const result = await response.json() as { enabled: boolean; products: string[] };
        if (!cancelled) { setAccess(result); setError(""); }
        return result;
      }).catch((cause: unknown) => { if (!cancelled) setError(cause instanceof Error ? cause.message : "Could not verify access. Please reload and try again."); return null; });
    void check();
    // Checkout can return before the signed webhook has been delivered.
    let attempts = 0;
    const params = new URLSearchParams(window.location.search);
    const purchasedProduct = params.get("product");
    const timer = session && params.get("purchase") === "success"
      ? window.setInterval(() => {
          if (++attempts > 15) { window.clearInterval(timer); return; }
          void check().then(result => {
            if (result && (purchasedProduct === "editor" || purchasedProduct === "full") && hasPurchasedAccess(result.products, purchasedProduct)) window.clearInterval(timer);
          });
        }, 2000) : undefined;
    return () => { cancelled = true; if (timer !== undefined) window.clearInterval(timer); };
  }, [session]);
  const checkout = async (product: "editor" | "full") => {
    if (!session) { setError("Sign in before purchasing access."); return; }
    setError("Opening checkout…");
    try {
      const response = await fetch("/api/billing/checkout", { method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ product, consent: { immediateSupply: true, cancellationAcknowledged: true, version: LEGAL_VERSION } }) });
      const result = await response.json() as { client_secret?: string; error?: string };
      if (!response.ok || !result.client_secret) throw new Error(result.error ?? "Checkout unavailable.");
      setClientSecret(result.client_secret);
      setCheckoutProduct(product);
      setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Checkout unavailable."); }
  };
  return { access, error, checkout, clientSecret, checkoutProduct, closeCheckout: () => setClientSecret("") };
}

type CheckoutForm = {
  mount: (element: HTMLElement) => void;
  destroy: () => void;
  on: (event: "confirm", handler: (event: unknown) => void) => void;
};
type CheckoutSdk = {
  createForm: (options: { layout: "expanded" }) => CheckoutForm;
  loadActions: () => Promise<{ type: "success"; actions: { confirm: (options: { formConfirmEvent: unknown }) => Promise<{ type: string; error?: { message?: string } }> } } | { type: "error"; error?: { message?: string } }>;
};
type StripeFactory = (key: string) => { initCheckoutFormSdk: (options: { clientSecret: string; appearance: object }) => CheckoutSdk };

export function EmbeddedCheckout({ clientSecret, product, onClose }: { clientSecret: string; product: "editor" | "full"; onClose: () => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    let form: CheckoutForm | undefined;
    const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    const initialize = async () => {
      try {
        if (!key) throw new Error("Stripe publishable key is not configured.");
        const factory = (window as Window & { Stripe?: StripeFactory }).Stripe;
        if (!factory) throw new Error("Stripe could not load.");
        if (cancelled || !container.current) return;
        const checkout = factory(key).initCheckoutFormSdk({ clientSecret, appearance: {
          theme: "stripe", labels: "auto", inputs: "spaced", variables: {
            borderRadius: "4px", colorBackground: "#ffffff", colorDanger: "#df1b41", colorPrimary: "#0570de",
            colorSuccess: "#00c853", colorText: "#30313d", fontFamily: "default", fontSizeBase: "16px", spacingUnit: "4px",
          },
        } });
        form = checkout.createForm({ layout: "expanded" });
        form.mount(container.current);
        const result = await checkout.loadActions();
        if (cancelled) return;
        if (result.type !== "success") throw new Error(result.error?.message ?? "Checkout could not load.");
        form.on("confirm", async event => {
          try {
            const confirmation = await result.actions.confirm({ formConfirmEvent: event });
            if (confirmation.type === "error" && !cancelled) setError(confirmation.error?.message ?? "Payment could not be completed.");
            else if (confirmation.type === "success" && !cancelled) window.location.assign("/?purchase=success&product=" + product);
          } catch { if (!cancelled) setError("Payment could not be completed. Please try again."); }
        });
      } catch (cause) { if (!cancelled) setError(cause instanceof Error ? cause.message : "Checkout could not load."); }
    };
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://js.stripe.com/dahlia/stripe.js"]');
    const script = existing ?? document.createElement("script");
    const onLoad = () => void initialize();
    const onError = () => { if (!cancelled) setError("Stripe could not load."); };
    if ((window as Window & { Stripe?: StripeFactory }).Stripe) onLoad();
    else {
      script.addEventListener("load", onLoad);
      script.addEventListener("error", onError);
      if (!existing) { script.src = "https://js.stripe.com/dahlia/stripe.js"; script.async = true; document.head.appendChild(script); }
    }
    return () => { cancelled = true; script.removeEventListener("load", onLoad); script.removeEventListener("error", onError); form?.destroy(); };
  }, [clientSecret, product]);
  return <section className="welcome-card"><h2>Secure Checkout</h2><div ref={container} />
    {error && <p role="alert">{error}</p>}<button className="button button-secondary" onClick={onClose}>Back</button></section>;
}

export function PurchaseAccess({ product, session, error, checkout, onSignIn, onBack, owned, onContinue }: {
  product: "editor" | "full"; session: Session | null; error: string;
  checkout: (product: "editor" | "full") => Promise<void>; onSignIn: () => void; onBack: () => void;
  owned: boolean; onContinue: () => void;
}) {
  const [consent, setConsent] = useState(false);
  return <section className="welcome-card"><h2>{product === "editor" ? "In-Game Editor Access" : "Full Game Access"}</h2>
    <p>{product === "editor" ? "£4.99" : "£9.99"} · One-time purchase</p>
    {!owned && session && <><p>Immediate digital access starts after payment. Read the <a href="/legal/terms" target="_blank" rel="noreferrer">Terms of Sale</a> and <a href="/legal/refunds" target="_blank" rel="noreferrer">Refunds Policy</a>.</p>
      <label className="legal-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> I expressly request immediate digital supply and acknowledge that I lose my 14-day change-of-mind cancellation right once supply begins. My rights for faulty content remain.</label></>}
    <button className="button button-primary" disabled={!owned && Boolean(session) && !consent} onClick={() => owned ? onContinue() : session ? void checkout(product) : onSignIn()}>{owned ? "Continue" : session ? "Continue to checkout" : "Sign in to continue"}</button>
    <p><a href="/legal/privacy" target="_blank" rel="noreferrer">Privacy Notice</a> · <a href="/legal/refunds" target="_blank" rel="noreferrer">Refunds and Cancellation</a></p>
    <button className="button button-secondary" onClick={onBack}>Back</button>
    {error && <p role="status">{error}</p>}
  </section>;
}

"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { tx } from "@/lib/i18n";
import { captchaMode, turnstileSiteKey, TURNSTILE_ORIGIN } from "@/lib/captcha";

type Props = { onToken: (token: string | null) => void };
export type CaptchaHandle = { reset: () => void };

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id: string) => void;
};

const SCRIPT_SRC = `${TURNSTILE_ORIGIN}/turnstile/v0/api.js?render=explicit`;

function turnstileApi(): TurnstileApi | undefined {
  return (window as unknown as { turnstile?: TurnstileApi }).turnstile;
}

/**
 * Auth captcha. Hidden when the config flag is off.
 * Turnstile loads from Cloudflare when a site key is present. Mock mode is a labelled checkbox for tests.
 * Tokens are single-use: call reset() after every Auth attempt so the next try gets a fresh token.
 */
export const Captcha = forwardRef<CaptchaHandle, Props>(function Captcha({ onToken }, ref) {
  const mode = captchaMode();
  const host = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;
  const [checked, setChecked] = useState(false);
  const lang = typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "nl";

  useImperativeHandle(ref, () => ({
    reset() {
      onTokenRef.current(null);
      if (mode === "mock") {
        setChecked(false);
        return;
      }
      const api = typeof window !== "undefined" ? turnstileApi() : undefined;
      if (widgetId.current && api) api.reset(widgetId.current);
    },
  }), [mode]);

  useEffect(() => {
    if (mode !== "turnstile") return;
    const key = turnstileSiteKey();
    if (!key || !host.current) return;
    let cancelled = false;
    const render = () => {
      if (cancelled || !host.current) return;
      const api = turnstileApi();
      if (!api) return;
      if (widgetId.current) {
        try { api.remove(widgetId.current); } catch { /* already gone */ }
        widgetId.current = null;
      }
      widgetId.current = api.render(host.current, {
        sitekey: key,
        theme: "light",
        language: lang,
        appearance: "always",
        callback: (t: string) => onTokenRef.current(t),
        "expired-callback": () => onTokenRef.current(null),
        "error-callback": () => onTokenRef.current(null),
      });
    };
    const teardown = () => {
      cancelled = true;
      const api = turnstileApi();
      if (widgetId.current && api) {
        try { api.remove(widgetId.current); } catch { /* already gone */ }
      }
      widgetId.current = null;
    };
    if (turnstileApi()) {
      render();
      return teardown;
    }
    let script = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", render);
    if (turnstileApi()) render();
    return () => {
      script?.removeEventListener("load", render);
      teardown();
    };
  }, [mode, lang]);

  if (mode === "off") return null;

  if (mode === "mock") {
    return (
      <label data-testid="captcha" className="mb-3 flex min-h-11 items-center gap-2 rounded-xl border border-line p-3 text-sm">
        <input
          type="checkbox"
          data-testid="captcha-mock"
          checked={checked}
          onChange={(e) => { setChecked(e.target.checked); onToken(e.target.checked ? "mock-ok" : null); }}
        />
        <span>{tx("Ik ben geen robot", "I am not a robot")}</span>
      </label>
    );
  }

  return (
    <div className="mb-3">
      <p className="mb-1 text-xs text-muted">{tx("Bevestig dat je geen robot bent", "Confirm you are not a robot")}</p>
      <div data-testid="captcha" ref={host} />
    </div>
  );
});

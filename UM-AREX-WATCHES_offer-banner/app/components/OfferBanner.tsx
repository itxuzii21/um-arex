"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useStore } from "../data/StoreProvider";

const pad = (value: number) => String(value).padStart(2, "0");

function splitRemaining(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

/**
 * Limited-time offer banner for the home page.
 * Controlled from Admin > Website content > Limited-time offer.
 */
export default function OfferBanner() {
  const { settings } = useStore();

  const endsAtMs = settings.offerEndsAt ? new Date(settings.offerEndsAt).getTime() : NaN;
  const hasDeadline = Number.isFinite(endsAtMs);

  // `now` stays null until the browser has mounted, so the server HTML and the
  // first client render match (no hydration warnings from the countdown).
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = hasDeadline ? window.setInterval(tick, 1000) : undefined;
    return () => {
      window.clearTimeout(first);
      if (timer) window.clearInterval(timer);
    };
  }, [hasDeadline]);

  if (settings.offerEnabled !== true) return null;
  if (now === null) return null;
  if (hasDeadline && endsAtMs <= now) return null;
  if (!settings.offerTitle) return null;

  const time = hasDeadline ? splitRemaining(endsAtMs - now) : null;
  const link = (settings.offerCtaLink || "").trim();
  const buttonText = (settings.offerCtaText || "").trim();
  const buttonClass =
    "inline-flex items-center justify-center whitespace-nowrap rounded-sm bg-brand-gold px-6 py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-green-dark transition hover:bg-brand-gold-light";

  const units = time
    ? [
        ...(time.days > 0 ? [{ value: time.days, label: "Days" }] : []),
        { value: time.hours, label: "Hrs" },
        { value: time.minutes, label: "Min" },
        { value: time.seconds, label: "Sec" },
      ]
    : [];

  return (
    <section
      aria-label="Limited time offer"
      className="relative z-10 border-b border-brand-gold/30 bg-gradient-to-r from-brand-green-dark via-brand-green-glow to-brand-green-dark px-5 py-3.5 sm:px-8"
    >
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-center gap-x-7 gap-y-3 text-center">
        {settings.offerBadge ? (
          <span className="whitespace-nowrap rounded-sm bg-brand-gold px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-brand-green-dark">
            {settings.offerBadge}
          </span>
        ) : null}

        <div className="flex flex-col gap-0.5">
          <strong className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-cream sm:text-base">
            {settings.offerTitle}
          </strong>
          {settings.offerDescription ? (
            <span className="text-xs text-brand-cream-muted">{settings.offerDescription}</span>
          ) : null}
        </div>

        {units.length > 0 ? (
          <div className="flex gap-2" aria-label="Time remaining">
            {units.map((unit) => (
              <div
                key={unit.label}
                className="min-w-[52px] rounded-sm border border-brand-gold/40 bg-black/25 px-2 py-1.5 text-center leading-none"
              >
                <b className="block text-lg font-semibold tabular-nums text-brand-gold">{pad(unit.value)}</b>
                <small className="mt-1 block text-[9px] uppercase tracking-[0.16em] text-brand-cream-muted">
                  {unit.label}
                </small>
              </div>
            ))}
          </div>
        ) : null}

        {buttonText && link ? (
          link.startsWith("/") ? (
            <Link href={link} className={buttonClass}>
              {buttonText}
            </Link>
          ) : (
            <a
              href={link}
              className={buttonClass}
              {...(link.startsWith("#") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
            >
              {buttonText}
            </a>
          )
        ) : null}
      </div>
    </section>
  );
}

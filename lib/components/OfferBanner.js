'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/StoreProvider';

function pad(value) {
  return String(value).padStart(2, '0');
}

function splitRemaining(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

// Limited-time offer banner for the home page.
// Controlled from Admin > Edit Home Page > "Limited-Time Offer Banner".
export default function OfferBanner() {
  const { content } = useStore();
  const home = content.home || {};

  const endsAtMs = home.offerEndsAt ? new Date(home.offerEndsAt).getTime() : NaN;
  const hasDeadline = Number.isFinite(endsAtMs);

  // `now` stays null until the browser has mounted, so the server HTML and the
  // first client render match (no hydration warnings from the countdown).
  const [now, setNow] = useState(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = hasDeadline ? setInterval(tick, 1000) : null;
    return () => {
      clearTimeout(first);
      if (timer) clearInterval(timer);
    };
  }, [hasDeadline]);

  if (home.offerEnabled !== true) return null;
  if (now === null) return null;
  if (hasDeadline && endsAtMs <= now) return null;
  if (!home.offerTitle) return null;

  const time = hasDeadline ? splitRemaining(endsAtMs - now) : null;
  const link = String(home.offerButtonLink || '').trim();
  const isInternal = link.startsWith('/');
  const buttonText = String(home.offerButtonText || '').trim();

  return (
    <div className="offer-banner" role="region" aria-label="Limited time offer">
      <div className="offer-banner-inner">
        {home.offerBadge ? <span className="offer-badge">{home.offerBadge}</span> : null}

        <div className="offer-text">
          <strong>{home.offerTitle}</strong>
          {home.offerDescription ? <span>{home.offerDescription}</span> : null}
        </div>

        {time ? (
          <div className="offer-countdown" aria-label="Time remaining">
            {time.days > 0 ? (
              <div className="offer-unit"><b>{pad(time.days)}</b><small>Days</small></div>
            ) : null}
            <div className="offer-unit"><b>{pad(time.hours)}</b><small>Hrs</small></div>
            <div className="offer-unit"><b>{pad(time.minutes)}</b><small>Min</small></div>
            <div className="offer-unit"><b>{pad(time.seconds)}</b><small>Sec</small></div>
          </div>
        ) : null}

        {buttonText && link ? (
          isInternal ? (
            <Link href={link} className="offer-button">{buttonText}</Link>
          ) : (
            <a href={link} className="offer-button" target="_blank" rel="noopener noreferrer">
              {buttonText}
            </a>
          )
        ) : null}
      </div>
    </div>
  );
}

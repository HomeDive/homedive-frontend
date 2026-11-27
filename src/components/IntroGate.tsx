'use client';

import { useState, useCallback, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { PASSWORD_RESET_PATH } from '@/lib/auth';
import { setIntroAnimationSeen } from '@/lib/cache';
import { loaderImages } from '@/generated/loaderImages';

export default function IntroGate({ children }: { children: React.ReactNode }) {
  const [seen, setSeen] = useState(false);
  const pathname = usePathname();
  const shouldSkipIntro = pathname === PASSWORD_RESET_PATH;

  useEffect(() => {
    try {
      setSeen(
        document.cookie
          .split(';')
          .some((part) => part.trim().startsWith('hd_seen_intro=')),
      );
    } catch {}
  }, []);

  const markSeen = useCallback(() => {
    setSeen(true);
    try {
      document.cookie =
        'hd_seen_intro=1; Max-Age=31536000; Path=/; SameSite=Lax';
      setIntroAnimationSeen();
    } catch {}
  }, []);

  if (shouldSkipIntro) {
    return <>{children}</>;
  }

  return (
    <>
      {!seen && <IntroAnimation onDone={markSeen} />}
      <div className={seen ? 'page-content-fade-in' : ''}>{children}</div>
    </>
  );
}

// Your existing animation component
function IntroAnimation({ onDone }: { onDone: () => void }) {
  // Set localStorage flag after animation completes (3.6 seconds)
  useEffect(() => {
    const timer = setTimeout(() => {
      onDone();
    }, 3600);

    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <div className="loader">
      <div className="loader-content">
        <div className="loader-container">
          <div className="loader-card loader-card-1">
            <img src={loaderImages[0]} alt="Card 1" decoding="sync" />
          </div>
          <div className="loader-card loader-card-2">
            <img src={loaderImages[1]} alt="Card 2" decoding="sync" />
          </div>
          <div className="loader-card-3-wrapper">
            <div className="loader-card loader-card-3">
              <img src={loaderImages[2]} alt="Card 3" decoding="sync" />
            </div>
            <div className="loader-card-3-back">
              <img src="/loader/load-logo.svg" alt="HomeDive Logo" />
            </div>
          </div>
          <div className="loader-card loader-card-4">
            <img src={loaderImages[3]} alt="Card 4" decoding="sync" />
          </div>
          <div className="loader-card loader-card-5">
            <img src={loaderImages[4]} alt="Card 5" decoding="sync" />
          </div>
        </div>
        <div className="loader-text label-small">
          Because a Home is more than a house.
        </div>
      </div>
      <div className="loader-bottom-text label-medium">HomeDive.</div>
    </div>
  );
}

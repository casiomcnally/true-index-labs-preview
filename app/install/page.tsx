"use client";

import { useEffect, useState } from "react";

type PromptEvent = Event & { prompt: () => Promise<void> };

export default function InstallPage() {
  const [deferred, setDeferred] = useState<PromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isiOS, setIsiOS] = useState(false);

  useEffect(() => {
    setIsiOS(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const standalone = window.matchMedia("(display-mode: standalone)").matches;
    setInstalled(standalone);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as PromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  return (
    <section className="section">
      <div className="shell">
        <div className="kicker">Installable PWA preview</div>
        <h1 style={{ fontSize: "clamp(2.4rem, 6vw, 4.4rem)" }}>Download the True Index Labs app.</h1>
        {installed ? <p className="lede">This preview is already running as an installed app.</p> : null}
        {deferred ? (
          <button className="btn btn-primary" type="button" onClick={() => deferred.prompt()}>
            Install on this device
          </button>
        ) : null}
        {isiOS ? (
          <div className="panel panel-pad">
            <h3>Add to Home Screen on iPhone or iPad</h3>
            <ol>
              <li>Open this page in Safari.</li>
              <li>Tap the Share button.</li>
              <li>Choose Add to Home Screen.</li>
              <li>Confirm True Index.</li>
            </ol>
          </div>
        ) : (
          <p className="lede">On supported Android and desktop browsers, use the install button when it appears. Otherwise use the browser menu to install the app.</p>
        )}
      </div>
    </section>
  );
}

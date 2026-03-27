import { useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import App from "./App";
import { hydrateAuthStore } from "./store/authStore";
import "./styles.css";

function AuthBootstrap() {
  const [ready, setReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const isNative = Capacitor.isNativePlatform();

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      if (typeof document !== "undefined") {
        document.body.classList.toggle("native-mobile", isNative);
      }

      await hydrateAuthStore();
      const splashDelay = isNative ? 1200 : 500;
      window.setTimeout(() => {
        if (active) {
          setReady(true);
          setShowSplash(false);
        }
      }, splashDelay);
    }

    bootstrap();
    return () => {
      active = false;
      if (typeof document !== "undefined") {
        document.body.classList.remove("native-mobile");
      }
    };
  }, [isNative]);

  if (!ready || showSplash) {
    return (
      <main className="splash-screen">
        <section className="splash-card">
          <div className="splash-mark">MB</div>
          <p className="eyebrow">Math Blitz</p>
          <h1>Ready. Set. Solve.</h1>
          <p className="muted">Launching your next round...</p>
        </section>
      </main>
    );
  }

  return (
    <BrowserRouter>
      <App />
    </BrowserRouter>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<AuthBootstrap />);

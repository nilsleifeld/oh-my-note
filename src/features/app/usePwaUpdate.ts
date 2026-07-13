import { useCallback, useEffect, useRef, useState } from "react";

export function usePwaUpdate() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const registrationRef = useRef<ServiceWorkerRegistration | undefined>(
    undefined,
  );
  const refreshing = useRef(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    let mounted = true;
    const markUpdateAvailable = () => {
      if (mounted && navigator.serviceWorker.controller) {
        setUpdateAvailable(true);
      }
    };

    const register = async () => {
      const registration = await navigator.serviceWorker.register("/sw.js");
      registrationRef.current = registration;
      if (registration.waiting) markUpdateAvailable();

      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener("statechange", () => {
          if (worker.state === "installed") markUpdateAvailable();
        });
      });
    };

    void register().catch(() => {
      // Service workers are optional; the app remains usable without one.
    });

    const refreshOnFocus = () => {
      if (document.visibilityState === "visible") {
        void registrationRef.current?.update();
      }
    };
    document.addEventListener("visibilitychange", refreshOnFocus);
    const interval = window.setInterval(refreshOnFocus, 60_000);

    const onControllerChange = () => {
      if (refreshing.current) window.location.reload();
    };
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      onControllerChange,
    );

    return () => {
      mounted = false;
      document.removeEventListener("visibilitychange", refreshOnFocus);
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        onControllerChange,
      );
      window.clearInterval(interval);
    };
  }, []);

  const update = useCallback(() => {
    const waiting = registrationRef.current?.waiting;
    if (!waiting) return;
    refreshing.current = true;
    waiting.postMessage({ type: "SKIP_WAITING" });
  }, []);

  return { updateAvailable, update };
}

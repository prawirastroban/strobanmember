import { useState, useEffect } from "react";

export function PageLoader() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setShow(true), 300);
    return () => window.clearTimeout(t);
  }, []);

  if (!show) return null;

  return (
    <div className="flex min-h-[50vh] w-full items-center justify-center p-8">
      <img
        src="/stroban-logo.png"
        alt="Loading..."
        className="h-12 w-12 animate-pulse object-contain opacity-85"
      />
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

const parts = (until) => {
  const total = Math.max(0, new Date(until).getTime() - Date.now());
  return {
    days: Math.floor(total / 86400000),
    hours: Math.floor((total / 3600000) % 24),
    mins: Math.floor((total / 60000) % 60),
    secs: Math.floor((total / 1000) % 60),
  };
};

export default function Countdown({ unlockAt }) {
  const [time, setTime] = useState(() => parts(unlockAt));
  useEffect(() => {
    const id = setInterval(() => setTime(parts(unlockAt)), 1000);
    return () => clearInterval(id);
  }, [unlockAt]);
  return (
    <div className="countdown" aria-label="Countdown to New Year">
      {Object.entries(time).map(([label, value]) => (
        <span key={label}><b>{String(value).padStart(2, "0")}</b><small>{label}</small></span>
      ))}
    </div>
  );
}

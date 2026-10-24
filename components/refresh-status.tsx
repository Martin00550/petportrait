"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
export default function RefreshStatus() {
  const router = useRouter();
  const [attempts, setAttempts] = useState(0);
  useEffect(() => {
    if (attempts >= 12) return;
    const timer = setTimeout(() => {
      router.refresh();
      setAttempts((v) => v + 1);
    }, 5000);
    return () => clearTimeout(timer);
  }, [attempts, router]);
  return (
    <button
      className="button secondary"
      onClick={() => {
        router.refresh();
        setAttempts(0);
      }}
    >
      Check payment status again
    </button>
  );
}

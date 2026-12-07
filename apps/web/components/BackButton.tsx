"use client";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";

export function BackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="back-btn"
      aria-label="Go back"
      onClick={() => (history.length > 1 ? router.back() : router.push("/"))}
    >
      <Icon n="left" />
    </button>
  );
}

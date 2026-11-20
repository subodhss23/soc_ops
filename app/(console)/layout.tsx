"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Shell } from "@/components/shell";
import { BootScreen, ToastHost } from "@/components/ui";
import { hydrateStore, tick, useSoc } from "@/lib/store";

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const hydrated = useSoc((s) => s.hydrated);
  const profile = useSoc((s) => s.profile);
  const theme = useSoc((s) => s.settings.theme);

  useEffect(() => {
    hydrateStore();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setInterval(() => tick(), 1000);
    return () => clearInterval(timer);
  }, [hydrated]);

  useEffect(() => {
    if (hydrated && !profile) router.replace("/login");
  }, [hydrated, profile, router]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  if (!hydrated) return <BootScreen message="Restoring analyst workspace" />;
  if (!profile) return <BootScreen message="Redirecting to secure sign-in" />;

  return (
    <>
      <Shell>{children}</Shell>
      <ToastHost />
    </>
  );
}

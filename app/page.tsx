"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getState, hydrateStore } from "@/lib/store";
import { BootScreen } from "@/components/ui";

export default function EntryPage() {
  const router = useRouter();

  useEffect(() => {
    hydrateStore();
    const current = getState();
    if (current.profile) router.replace("/learn");
    else router.replace("/login");
  }, [router]);

  return <BootScreen message="Initializing Aegis workspace" />;
}

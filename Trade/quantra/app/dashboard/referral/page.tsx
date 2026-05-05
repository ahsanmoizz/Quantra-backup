"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ReferralPage() {
  const router = useRouter();

  useEffect(() => {
    router.push("/dashboard/network");
  }, [router]);

  return null;
}
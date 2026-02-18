"use client";

import { Suspense } from "react";
import SubsStatusCard from "@/components/pabrik-startup/subs/subs-status";
import { useSearchParams } from "next/navigation";

function PaymentStatusContent() {
  const searchParams = useSearchParams();
  const tripayRef = searchParams.get("tripay_reference");
  const merchantRef = searchParams.get("tripay_merchant_ref");

  return <SubsStatusCard tripayRef={tripayRef} merchantRef={merchantRef} />;
}

function PaymentStatusPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading...</div>}>
      <PaymentStatusContent />
    </Suspense>
  );
}

export default PaymentStatusPage;

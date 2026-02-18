"use client";

import { Suspense } from "react";
import SubsCheckoutCard from "@/components/pabrik-startup/subs/subs-checkout";
import React from "react";

function CheckoutPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading...</div>}>
      <SubsCheckoutCard />
    </Suspense>
  );
}

export default CheckoutPage;
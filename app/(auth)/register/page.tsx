import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthCardSkeleton, GuestOnly } from "@/components/auth/guest-only";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "สมัครสมาชิก | ZEROWEAR",
  description: "สร้างบัญชีสมาชิกใหม่ที่ ZEROWEAR Store",
};

export default function RegisterPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <GuestOnly>
        <RegisterForm />
      </GuestOnly>
    </Suspense>
  );
}

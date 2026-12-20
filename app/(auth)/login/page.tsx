import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthCardSkeleton, GuestOnly } from "@/components/auth/guest-only";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "เข้าสู่ระบบ | ZEROWEAR",
  description: "เข้าสู่ระบบบัญชี ZEROWEAR Store",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <GuestOnly>
        <LoginForm />
      </GuestOnly>
    </Suspense>
  );
}

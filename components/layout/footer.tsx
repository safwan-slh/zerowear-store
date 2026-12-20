import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-col gap-1">
          <span className="font-semibold tracking-[0.18em] text-foreground">
            ZEROWEAR
          </span>
          <p className="text-xs">
            Minimalist Everyday Apparel — Mini E-Commerce + Stripe Payment
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs">
          <Link href="/" className="transition-colors hover:text-foreground">
            หน้าร้าน
          </Link>
          <Link
            href="/login"
            className="transition-colors hover:text-foreground"
          >
            เข้าสู่ระบบ
          </Link>
          <Link
            href="/register"
            className="transition-colors hover:text-foreground"
          >
            สมัครสมาชิก
          </Link>
          <span className="text-muted-foreground/70">© 2026 ZEROWEAR</span>
        </div>
      </div>
    </footer>
  );
}

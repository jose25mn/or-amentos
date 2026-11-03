import Link from "next/link";

import { Logo } from "@/components/layout/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col px-4 py-6" style={{ ["--logo-bg" as string]: "var(--background)" }}>
      <Link href="/" className="mx-auto mb-10 sm:mx-0">
        <Logo />
      </Link>
      <div className="mx-auto w-full max-w-sm flex-1">{children}</div>
    </main>
  );
}

import type { Metadata } from "next";

/**
 * Admin pages read the session cookie and URL params at request time, and the
 * root layout's header reads the pathname, so these routes cannot be part of
 * the static shell. Opt out of instant-navigation validation for them.
 */
export const instant = false;

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="mx-auto w-full max-w-4xl px-5 pb-20 pt-28 md:px-8 md:pt-32">
      {children}
    </div>
  );
}

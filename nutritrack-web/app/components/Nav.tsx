"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";

export default function Nav() {
  const { user, signOut } = useAuth();
  return (
    <nav className="flex items-center justify-between border-b border-black/10 dark:border-white/15 px-4 py-3">
      <Link href="/" className="font-semibold">
        NutriTrack
      </Link>
      <div className="flex items-center gap-4 text-sm">
        {!user && (
          <Link href="/marketing" className="hover:underline">
            Features
          </Link>
        )}
        {user && (
          <>
            <Link href="/scan" className="hover:underline">
              Scan
            </Link>
            <Link href="/meal" className="hover:underline">
              Meals
            </Link>
            <Link href="/charts" className="hover:underline">
              Analytics
            </Link>
          </>
        )}
        <Link href="/upgrade" className="hover:underline">
          Upgrade
        </Link>
        {user ? (
          <>
            <span className="text-black/60 dark:text-white/60">
              Logged in as {user.email}
            </span>
            <button onClick={() => signOut()} className="hover:underline">
              Sign out
            </button>
          </>
        ) : null}
      </div>
    </nav>
  );
}

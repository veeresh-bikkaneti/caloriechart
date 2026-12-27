"use client";

import Link from "next/link";
import { useAuth } from "../components/AuthProvider";

export default function MarketingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="py-12 md:py-20 text-center space-y-6">
        <h1 className="text-4xl md:text-5xl font-bold leading-tight">
          Snap. Cook. Eat.
        </h1>
        <p className="text-lg md:text-xl text-black/70 dark:text-white/70 max-w-2xl mx-auto">
          Take a photo of your fridge and get instant recipe suggestions. Track your nutrition effortlessly.
        </p>
        {user ? (
          <Link
            href="/scan"
            className="inline-block px-8 py-3 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors"
          >
            Start Scanning
          </Link>
        ) : (
          <Link
            href="/"
            className="inline-block px-8 py-3 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors"
          >
            Get Started Free
          </Link>
        )}
      </section>

      {/* Features Section */}
      <section className="py-12 md:py-16 space-y-8">
        <h2 className="text-3xl font-bold text-center">Why NutriTrack?</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3 text-center">
            <div className="text-4xl">📷</div>
            <h3 className="text-xl font-semibold">Instant Recognition</h3>
            <p className="text-black/60 dark:text-white/60">
              AI identifies ingredients in seconds. No typing, no searching.
            </p>
          </div>

          <div className="space-y-3 text-center">
            <div className="text-4xl">👨‍🍳</div>
            <h3 className="text-xl font-semibold">Smart Recipes</h3>
            <p className="text-black/60 dark:text-white/60">
              Get recipe suggestions based on exactly what you have.
            </p>
          </div>

          <div className="space-y-3 text-center">
            <div className="text-4xl">📊</div>
            <h3 className="text-xl font-semibold">Nutrition Tracking</h3>
            <p className="text-black/60 dark:text-white/60">
              Track macros, calories, and build healthy habits.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-12 md:py-16 space-y-8">
        <h2 className="text-3xl font-bold text-center">Pricing</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
          {/* Free Tier */}
          <div className="rounded-lg border border-black/15 dark:border-white/20 p-8 space-y-4">
            <h3 className="text-2xl font-semibold">Free</h3>
            <p className="text-3xl font-bold">Free</p>
            <ul className="space-y-2 text-sm text-black/70 dark:text-white/70">
              <li>✓ 5 scans/month</li>
              <li>✓ Basic recipes</li>
              <li>✓ Macro overview</li>
            </ul>
            {user ? (
              <button
                disabled
                className="w-full px-4 py-2 rounded-lg bg-black/10 dark:bg-white/10 text-black/60 dark:text-white/60 font-semibold cursor-default"
              >
                Current Plan
              </button>
            ) : (
              <Link
                href="/"
                className="block w-full px-4 py-2 rounded-lg border border-black/20 dark:border-white/20 text-center font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              >
                Sign Up
              </Link>
            )}
          </div>

          {/* Pro Tier */}
          <div className="rounded-lg border-2 border-green-600 bg-green-50 dark:bg-green-950/20 p-8 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-semibold">Pro</h3>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-green-600 text-white">
                Recommended
              </span>
            </div>
            <p className="text-3xl font-bold">
              $14.99<span className="text-base font-normal text-black/70 dark:text-white/70">/mo</span>
            </p>
            <ul className="space-y-2 text-sm text-black/70 dark:text-white/70">
              <li>✓ Unlimited scans</li>
              <li>✓ Advanced recipes</li>
              <li>✓ Full nutrition tracking</li>
              <li>✓ Saved meal history</li>
              <li>✓ Custom meal plans</li>
            </ul>
            {user ? (
              <Link
                href="/upgrade"
                className="block w-full px-4 py-2 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors text-center"
              >
                Upgrade Now
              </Link>
            ) : (
              <Link
                href="/"
                className="block w-full px-4 py-2 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors text-center"
              >
                Get Started
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 md:py-16 text-center space-y-6 border-t border-black/10 dark:border-white/15">
        <h2 className="text-3xl font-bold">Ready to track your nutrition?</h2>
        <p className="text-lg text-black/70 dark:text-white/70">
          Join thousands of users who are eating smarter.
        </p>
        {user ? (
          <Link
            href="/scan"
            className="inline-block px-8 py-3 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors"
          >
            Start Scanning
          </Link>
        ) : (
          <Link
            href="/"
            className="inline-block px-8 py-3 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors"
          >
            Sign Up Free
          </Link>
        )}
      </section>
    </div>
  );
}

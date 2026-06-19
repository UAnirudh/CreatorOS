'use client'

import Link from "next/link"
import { ArrowRight, Brain, Users, MessageSquare, Sparkles, BarChart3, Search } from "lucide-react"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <nav className="fixed top-0 z-50 w-full border-b border-neutral-800/50 bg-neutral-950/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600">
              <Brain className="h-4 w-4 text-white" />
            </div>
            <span className="text-sm font-semibold tracking-tight">CreatorOS</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-neutral-400 transition-colors hover:text-neutral-100">
              Sign In
            </Link>
            <Link
              href="/signup"
              className="inline-flex h-8 items-center rounded-md bg-indigo-600 px-3.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      <main>
        <section className="relative flex min-h-[85vh] flex-col items-center justify-center px-6 pt-14">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(99,102,241,0.08)_0%,_transparent_70%)]" />
          <div className="relative z-10 mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-neutral-900 px-3 py-1 text-xs text-neutral-400">
              <Sparkles className="h-3 w-3 text-indigo-400" />
              AI-Powered Audience Intelligence
            </div>
            <h1 className="text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl">
              Remember Every Fan.
              <br />
              <span className="text-indigo-400">Understand Every Interaction.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-neutral-400">
              The Audience Relationship OS for creators. Build a living memory of your audience — who they are, what they care about, and when they need you.
            </p>
            <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/signup"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-indigo-600 px-6 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
              >
                Start Free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="#features"
                className="inline-flex h-11 items-center rounded-lg border border-neutral-800 px-6 text-sm font-medium text-neutral-300 transition-colors hover:border-neutral-700 hover:text-white"
              >
                See How It Works
              </Link>
            </div>
          </div>
        </section>

        <section id="features" className="border-t border-neutral-800/50 py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-16 text-center">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Your audience is an asset. Treat it like one.
              </h2>
              <p className="mt-3 text-neutral-400">
                CreatorOS builds an Audience Graph from every interaction across every platform.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Users,
                  title: "Audience Memory",
                  desc: "Every commenter, subscriber, and supporter gets a profile. Their history, interests, and engagement — all in one place.",
                },
                {
                  icon: BarChart3,
                  title: "Relationship Scoring",
                  desc: "Automatically identify your superfans, core community, and casual viewers with AI-powered relationship intelligence.",
                },
                {
                  icon: Brain,
                  title: "AI Memory Engine",
                  desc: "Continuously updated memory profiles for each audience member. Know who they are before you reply.",
                },
                {
                  icon: Search,
                  title: "Semantic Search",
                  desc: 'Ask questions like "Who are my top supporters interested in robotics?" and get instant answers.',
                },
                {
                  icon: MessageSquare,
                  title: "Smart Replies",
                  desc: "AI-generated reply suggestions that reference audience history. Personal at scale.",
                },
                {
                  icon: Sparkles,
                  title: "Daily Insights",
                  desc: "Know who needs a response, which topics are growing, and who is becoming your next superfan.",
                },
              ].map((feature) => (
                <div
                  key={feature.title}
                  className="group rounded-xl border border-neutral-800 bg-neutral-900/50 p-6 transition-colors hover:border-neutral-700"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600/10">
                    <feature.icon className="h-5 w-5 text-indigo-400" />
                  </div>
                  <h3 className="mb-2 text-sm font-semibold">{feature.title}</h3>
                  <p className="text-sm leading-relaxed text-neutral-400">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-neutral-800/50 py-20">
          <div className="mx-auto max-w-2xl px-6 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Stop forgetting your audience.
            </h2>
            <p className="mt-3 text-neutral-400">
              Join creators who are building deeper relationships with the people who matter most.
            </p>
            <Link
              href="/signup"
              className="mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-indigo-600 px-6 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
            >
              Get Started Free <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-800/50 py-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2 text-sm text-neutral-500">
            <div className="flex h-5 w-5 items-center justify-center rounded bg-indigo-600">
              <Brain className="h-3 w-3 text-white" />
            </div>
            CreatorOS
          </div>
          <p className="text-xs text-neutral-600">&copy; {new Date().getFullYear()} CreatorOS</p>
        </div>
      </footer>
    </div>
  )
}

import React from "react";
import { Metadata } from "next";
import Link from "next/link";
import {
  Sparkles,
  Building2,
  MapPin,
  UserCheck,
  Globe,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "About Us | Outlier Humans Private Limited & Remotasks Studio",
  description:
    "Owned by Outlier Humans Private Limited (CIN: U32909KA2025PTC201918). Learn about owner Sean Byrnes, Outlier.ai heritage, our US head office in Oakland, California, and our Bengaluru registered office.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-neutral-50/50 pb-24">
      {/* Header Banner */}
      <section className="border-b border-neutral-200 bg-white py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-semibold text-neutral-800">
              <Building2 className="w-3.5 h-3.5" />
              <span>Corporate Profile &amp; Ownership</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-neutral-900 tracking-tight">
              About Outlier Humans Private Limited
            </h1>

            <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
              Owned and operated by{" "}
              <strong className="text-neutral-900">OUTLIER HUMANS PRIVATE LIMITED</strong>{" "}
              (CIN: <span className="font-mono text-neutral-900">U32909KA2025PTC201918</span>), building transparent AI talent infrastructure, privacy-first mobile software, and open-source engineering workflows.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        {/* Ownership & Founder Heritage */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Corporate Ownership Card */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-7 sm:p-8 shadow-sm space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-bold text-neutral-900">
                <ShieldCheck className="w-4 h-4" />
                <span>Owning Corporate Entity</span>
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 tracking-tight">
                  OUTLIER HUMANS PRIVATE LIMITED
                </h2>
                <p className="mt-1 text-xs font-mono text-neutral-500">
                  CIN: U32909KA2025PTC201918
                </p>
              </div>

              <p className="text-sm text-neutral-600 leading-relaxed">
                Outlier Humans Private Limited is the registered corporate entity owning and operating this platform, our verified application portfolio, and engineering operations in India.
              </p>
            </div>

            <div className="pt-4 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <a
                href="https://outlierhumans.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-neutral-900 hover:underline"
              >
                <Globe className="w-3.5 h-3.5" />
                outlierhumans.com
                <ExternalLink className="w-3 h-3 text-neutral-500" />
              </a>
              <Link
                href="/verify-employee"
                className="inline-flex items-center gap-1 font-medium text-neutral-600 hover:text-black transition-colors"
              >
                Employee Verification <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Owner & Founder Card */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-7 sm:p-8 shadow-sm space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-bold text-neutral-900">
                <UserCheck className="w-4 h-4" />
                <span>Owner &amp; Founder</span>
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 tracking-tight">
                  Sean Byrnes
                </h2>
                <p className="mt-1 text-xs font-medium text-neutral-500">
                  Owner &amp; Founder of Outlier.ai
                </p>
              </div>

              <p className="text-sm text-neutral-600 leading-relaxed">
                Owner{" "}
                <strong className="text-neutral-900">Sean Byrnes</strong> founded the original{" "}
                <a
                  href="https://outlier.ai/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-neutral-900 underline decoration-neutral-300 hover:decoration-black"
                >
                  Outlier.ai
                </a>{" "}
                (an automated data analytics platform, later acquired by{" "}
                <strong className="text-neutral-900">SoundCommerce</strong> in 2022).
              </p>
            </div>

            <div className="pt-4 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <a
                href="https://outlier.ai/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-neutral-900 hover:underline"
              >
                <Sparkles className="w-3.5 h-3.5" />
                outlier.ai
                <ExternalLink className="w-3 h-3 text-neutral-500" />
              </a>
              <span className="text-[11px] text-neutral-500">
                Original Outlier.ai acquired by SoundCommerce (2022)
              </span>
            </div>
          </div>
        </div>

        {/* Global Offices: Registered India Office & US Head Office */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-7 sm:p-10 shadow-sm space-y-6">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-neutral-900 tracking-tight">
              Corporate &amp; Head Office Locations
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500">
              Official registered India corporate office and United States head office addresses.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Bengaluru Registered Address */}
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-lg bg-black text-white flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 block">
                      Registered Office (India)
                    </span>
                    <h3 className="text-sm font-bold text-neutral-900">
                      Outlier Humans Private Limited
                    </h3>
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs sm:text-sm text-neutral-700 leading-relaxed">
                <p>
                  4E, Flamingo Block Klasik, Nest Apartments, 27th CRS, HSR Layout, Bangalore South, Bengaluru, Karnataka – 560102, India
                </p>
              </div>

              <div className="pt-3 border-t border-neutral-200/80 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-500">CIN:</span>
                  <span className="font-mono font-semibold text-neutral-900">
                    U32909KA2025PTC201918
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-neutral-500">Website:</span>
                  <a
                    href="https://outlierhumans.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono font-semibold text-neutral-900 hover:underline inline-flex items-center gap-1"
                  >
                    outlierhumans.com
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>

            {/* Oakland US Head Office */}
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-lg bg-black text-white flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 block">
                      Head Office (United States)
                    </span>
                    <h3 className="text-sm font-bold text-neutral-900">
                      Outlier AI — Oakland, California
                    </h3>
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                <a
                  href="https://outlier.ai/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-neutral-900 underline decoration-neutral-300 hover:decoration-black"
                >
                  Outlier AI
                </a>{" "}
                is based in Oakland, California, with listed US addresses at:
              </p>

              <ul className="space-y-2 text-xs sm:text-sm text-neutral-800">
                <li className="flex items-start gap-2 rounded-lg bg-white border border-neutral-200 px-3 py-2.5">
                  <CheckCircle2 className="w-4 h-4 text-neutral-700 shrink-0 mt-0.5" />
                  <span>360 22nd St, Suite 600, Oakland, CA 94612</span>
                </li>
                <li className="flex items-start gap-2 rounded-lg bg-white border border-neutral-200 px-3 py-2.5">
                  <CheckCircle2 className="w-4 h-4 text-neutral-700 shrink-0 mt-0.5" />
                  <span>2100 Franklin St, Suite 355, Oakland, CA 94612</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Mission & Philosophy */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-8 sm:p-10 shadow-sm space-y-6">
          <h2 className="text-2xl font-bold text-neutral-900 tracking-tight">
            Our Development Philosophy
          </h2>
          <div className="prose prose-neutral text-sm text-neutral-600 leading-relaxed space-y-4">
            <p>
              Built with the conviction that software and AI talent ecosystems should be transparent, fast, and respectful of user privacy, our portfolio spans 14 production applications across gaming, machine learning, camera processing, and productivity alongside our verified AI gig discovery platform.
            </p>
            <p>
              Unlike conventional mobile apps loaded with intrusive advertising SDKs and tracking telemetry, our applications emphasize <strong>on-device compute</strong>. From running quantized neural networks locally with MediaPipe to executing OpenCV perspective warps in native C++ NDK, we prioritize user control and zero-cloud dependency wherever feasible.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-neutral-100">
            <div className="rounded-xl bg-neutral-50 p-4 border border-neutral-100">
              <h3 className="font-bold text-sm text-neutral-900">Privacy First</h3>
              <p className="text-xs text-neutral-500 mt-1">
                Zero data harvesting. Local storage with SQLCipher and on-device machine learning inference.
              </p>
            </div>
            <div className="rounded-xl bg-neutral-50 p-4 border border-neutral-100">
              <h3 className="font-bold text-sm text-neutral-900">Open-Source Core</h3>
              <p className="text-xs text-neutral-500 mt-1">
                We believe in community-driven code audits, reproducible benchmarks, and collaborative engineering.
              </p>
            </div>
            <div className="rounded-xl bg-neutral-50 p-4 border border-neutral-100">
              <h3 className="font-bold text-sm text-neutral-900">Production Standards</h3>
              <p className="text-xs text-neutral-500 mt-1">
                Strict CI/CD testing, TalkBack WCAG 2.1 AA accessibility compliance, and low battery consumption.
              </p>
            </div>
          </div>
        </div>

        {/* Tech Stack Spotlight */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-8 sm:p-10 shadow-sm space-y-6">
          <h2 className="text-2xl font-bold text-neutral-900 tracking-tight">
            Core Technology Stack
          </h2>
          <p className="text-xs text-neutral-500 -mt-3">
            The modern frameworks and native runtime engines powering our applications:
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-neutral-200 p-3 bg-neutral-50/50">
              <span className="font-bold text-neutral-900 block">Kotlin &amp; Compose</span>
              <span className="text-neutral-500 text-[11px]">Modern declarative Android UI</span>
            </div>
            <div className="rounded-xl border border-neutral-200 p-3 bg-neutral-50/50">
              <span className="font-bold text-neutral-900 block">OpenCV &amp; C++ NDK</span>
              <span className="text-neutral-500 text-[11px]">Real-time computer vision</span>
            </div>
            <div className="rounded-xl border border-neutral-200 p-3 bg-neutral-50/50">
              <span className="font-bold text-neutral-900 block">MediaPipe &amp; TFLite</span>
              <span className="text-neutral-500 text-[11px]">On-device quantized LLMs</span>
            </div>
            <div className="rounded-xl border border-neutral-200 p-3 bg-neutral-50/50">
              <span className="font-bold text-neutral-900 block">Godot &amp; Unity</span>
              <span className="text-neutral-500 text-[11px]">60FPS interactive 2D/3D engines</span>
            </div>
            <div className="rounded-xl border border-neutral-200 p-3 bg-neutral-50/50">
              <span className="font-bold text-neutral-900 block">Next.js &amp; TypeScript</span>
              <span className="text-neutral-500 text-[11px]">Web portal &amp; developer hub</span>
            </div>
            <div className="rounded-xl border border-neutral-200 p-3 bg-neutral-50/50">
              <span className="font-bold text-neutral-900 block">Supabase &amp; PostgreSQL</span>
              <span className="text-neutral-500 text-[11px]">Robust RLS security backend</span>
            </div>
            <div className="rounded-xl border border-neutral-200 p-3 bg-neutral-50/50">
              <span className="font-bold text-neutral-900 block">Tailwind CSS</span>
              <span className="text-neutral-500 text-[11px]">Obsidian Monochrome design</span>
            </div>
            <div className="rounded-xl border border-neutral-200 p-3 bg-neutral-50/50">
              <span className="font-bold text-neutral-900 block">GitHub Actions</span>
              <span className="text-neutral-500 text-[11px]">Automated test CI/CD pipelines</span>
            </div>
          </div>
        </div>

        {/* CTA Banner */}
        <div className="rounded-2xl bg-black text-white p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center sm:text-left">
            <h3 className="text-xl font-bold">Ready to collaborate with us?</h3>
            <p className="text-xs text-neutral-400 max-w-md">
              Submit an open-source contribution proposal, verify employment credentials, or contact our corporate team.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 justify-center sm:justify-end">
            <Link
              href="/contribute"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white text-black px-4 py-2.5 text-xs font-bold hover:bg-neutral-200 transition-colors"
            >
              Start Contributing <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 text-white px-4 py-2.5 text-xs font-semibold hover:bg-neutral-900 transition-colors"
            >
              Contact Team
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

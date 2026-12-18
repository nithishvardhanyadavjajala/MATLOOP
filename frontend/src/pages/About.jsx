import React from 'react';
import { ShieldCheck, BarChart3, Scale, Compass, ArrowRight } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import ScrollReveal from '../components/ScrollReveal';
import Button from '../components/Button';

export default function About() {
  return (
    <PublicLayout darkHero>
      {/* Editorial Mission Hero */}
      <section className="bg-[#0B0D0C] text-white pt-32 pb-20 border-b border-white/10">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 space-y-5">
          <span className="font-mono-spec text-xs uppercase tracking-widest text-[#A3E635]">
            ABOUT MATLOOP
          </span>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Making industrial material reuse discoverable, accountable, and verifiable.
          </h1>
          <p className="text-base sm:text-lg text-[#A8B0AA] leading-relaxed max-w-3xl">
            MATLOOP exists to solve a coordination gap: high-quality offcuts, reusable crates, event fixtures, and surplus equipment routinely go unused simply because local organizations lack a structured, trustworthy exchange layer.
          </p>
        </div>
      </section>

      {/* Problem & Approach */}
      <section className="py-20 bg-[#F7F7F4]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <ScrollReveal>
            <div className="rounded-2xl border border-[#E2E4DE] bg-white p-8 h-full">
              <Compass size={22} className="text-[#16A34A] mb-4" />
              <h2 className="font-display text-2xl font-bold text-[#111413]">The Material Reuse Problem</h2>
              <p className="text-sm text-[#4A524D] mt-3 leading-relaxed">
                Small manufacturers, repair businesses, event organizers, and community groups generate usable surplus every week. Traditional disposal channels obscure material specifications, making it hard for another organization to inspect condition grades, confirm dimensions, or reserve exact quantities reliably.
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.08}>
            <div className="rounded-2xl border border-[#E2E4DE] bg-white p-8 h-full">
              <ShieldCheck size={22} className="text-[#16A34A] mb-4" />
              <h2 className="font-display text-2xl font-bold text-[#111413]">Our Approach</h2>
              <p className="text-sm text-[#4A524D] mt-3 leading-relaxed">
                Rather than acting as an unstructured bulletin board, MATLOOP enforces mandatory units and condition grades, preserves negotiation history, locks reserved stock transactionally, requires two-party handover confirmation, and routes flags or quantity discrepancies to Network Verifiers.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Trust, Transparency & Responsible Reporting */}
      <section className="py-20 bg-white border-y border-[#E2E4DE]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 space-y-10">
          <ScrollReveal>
            <div className="max-w-3xl">
              <span className="font-mono-spec text-xs uppercase tracking-widest text-[#16A34A] font-semibold">
                MEASUREMENT INTEGRITY
              </span>
              <h2 className="font-display text-3xl font-extrabold text-[#111413] mt-2">
                Trust, transparency, and responsible reporting.
              </h2>
              <p className="text-sm sm:text-base text-[#5B635E] mt-3 leading-relaxed">
                Circularity platforms lose credibility when they treat listed inventory or unconfirmed requests as completed environmental savings. MATLOOP reports only recorded events from MySQL and separates verified exchanged quantities from listed or reserved stock.
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ScrollReveal>
              <div className="rounded-xl border border-[#E2E4DE] bg-[#F7F7F4] p-7 h-full">
                <Scale size={20} className="text-[#16A34A] mb-3" />
                <h3 className="font-display text-lg font-bold text-[#111413]">
                  SDG 12 — Responsible Consumption and Production
                </h3>
                <p className="text-sm text-[#4A524D] mt-2 leading-relaxed">
                  Platform records distinguish submitted listings, accepted reservations, and independently verified handovers by category and date—supporting auditable material reuse tracking without extrapolating unverified emissions claims.
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.08}>
              <div className="rounded-xl border border-[#E2E4DE] bg-[#F7F7F4] p-7 h-full">
                <BarChart3 size={20} className="text-[#16A34A] mb-3" />
                <h3 className="font-display text-lg font-bold text-[#111413]">
                  SDG 9 — Industry, Innovation and Infrastructure
                </h3>
                <p className="text-sm text-[#4A524D] mt-2 leading-relaxed">
                  Provides small manufacturers, repair studios, and event teams with digital B2B exchange infrastructure, safety moderation, and CSV-exportable audit logs.
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 bg-[#0B0D0C] text-white">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 text-center space-y-5">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold">
            Explore verified reuse in action.
          </h2>
          <p className="text-sm sm:text-base text-[#A8B0AA]">
            Browse active material listings or sign in to test the supplier-to-buyer handover and verifier workflow.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Button to="/marketplace" variant="primary" size="lg">
              Explore Marketplace <ArrowRight size={17} />
            </Button>
            <Button to="/how-it-works" variant="ghost" size="lg">
              How MATLOOP Works
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

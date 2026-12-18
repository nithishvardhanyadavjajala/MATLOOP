import React from 'react';
import {
  Factory,
  Wrench,
  CalendarDays,
  Users,
  CheckCircle2,
  Lock,
  Truck,
  FileCheck2,
  ArrowRight,
  Layers,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import ScrollReveal from '../components/ScrollReveal';
import Button from '../components/Button';

const TARGET_ORGS = [
  {
    icon: Factory,
    title: 'Manufacturers & Fabricators',
    desc: 'Redirect CNC offcuts, excess sheet stock, and clean packaging runs to regional workshops before disposal.',
  },
  {
    icon: Wrench,
    title: 'Repair Businesses',
    desc: 'Source grade-verified components, metal profiles, hardware, and enclosures at predictable specifications.',
  },
  {
    icon: CalendarDays,
    title: 'Event Organizers',
    desc: 'Circulate modular aluminum trusses, acoustic partitions, signage frames, and booth fixtures after expos.',
  },
  {
    icon: Users,
    title: 'Community & Reuse Partners',
    desc: 'Coordinate scheduled pickups for maker labs, vocational training studios, and local build collectives.',
  },
];

export default function Businesses() {
  return (
    <PublicLayout darkHero>
      {/* Enterprise Hero */}
      <section className="bg-[#0B0D0C] text-white pt-32 pb-20 border-b border-white/10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-3xl space-y-5">
            <span className="font-mono-spec text-xs uppercase tracking-widest text-[#A3E635]">
              MATLOOP FOR BUSINESSES
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Operational clarity for industrial suppliers and reuse buyers.
            </h1>
            <p className="text-base sm:text-lg text-[#A8B0AA] leading-relaxed">
              Designed for small manufacturers, repair workshops, event teams, and community organizations that need structured specifications, conflict-free quantity locking, and proof of handover.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Button to="/register" variant="primary" size="lg">
                Create Business Account <ArrowRight size={17} />
              </Button>
              <Button to="/marketplace" variant="ghost" size="lg">
                Inspect Live Catalog
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Target Organization Profiles */}
      <section className="py-20 bg-[#F7F7F4]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <ScrollReveal>
            <h2 className="font-display text-3xl font-extrabold text-[#111413] mb-10">
              Built for six core circular-economy participants
            </h2>
          </ScrollReveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TARGET_ORGS.map((org, idx) => {
              const Icon = org.icon;
              return (
                <ScrollReveal key={org.title} delay={idx * 0.06}>
                  <div className="h-full rounded-xl border border-[#E2E4DE] bg-white p-6">
                    <div className="w-10 h-10 rounded-lg bg-[#111413] text-[#A3E635] flex items-center justify-center mb-4">
                      <Icon size={19} />
                    </div>
                    <h3 className="font-display text-base font-bold text-[#111413]">{org.title}</h3>
                    <p className="text-xs sm:text-sm text-[#5B635E] mt-2 leading-relaxed">{org.desc}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Supplier vs Buyer Value Split */}
      <section className="py-20 bg-white border-y border-[#E2E4DE]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <ScrollReveal>
              <div className="rounded-2xl border border-[#E2E4DE] bg-[#F7F7F4] p-8 h-full">
                <span className="font-mono-spec text-xs uppercase tracking-widest text-[#16A34A] font-semibold">
                  SUPPLIER BENEFITS
                </span>
                <h3 className="font-display text-2xl font-bold text-[#111413] mt-2 mb-5">
                  Publish surplus once. Coordinate pickups without inbox chaos.
                </h3>
                <ul className="space-y-3 text-sm text-[#2C332F]">
                  {[
                    'Structured condition grading (New Surplus, Like New, Good, Fair, Refurbished)',
                    'Specify exact dimensions, composition, availability dates, and dock loading rules',
                    'Counter-offer partial quantities while keeping negotiation history intact',
                    'Automatic listing edit lock once stock is committed to an active exchange',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 size={17} className="text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.08}>
              <div className="rounded-2xl border border-[#E2E4DE] bg-[#F7F7F4] p-8 h-full">
                <span className="font-mono-spec text-xs uppercase tracking-widest text-[#16A34A] font-semibold">
                  BUYER BENEFITS
                </span>
                <h3 className="font-display text-2xl font-bold text-[#111413] mt-2 mb-5">
                  Source verifiable lots with guaranteed stock reservation.
                </h3>
                <ul className="space-y-3 text-sm text-[#2C332F]">
                  {[
                    'Server-side filtering by category, grade, minimum quantity, and city',
                    'Submit quote requests and pickup logistics proposals inline',
                    'Atomic quantity reservation prevents another buyer from taking your accepted lot',
                    'Two-party handover confirmation protects buyers if delivered counts differ',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 size={17} className="text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Enterprise Capability Grid */}
      <section className="py-20 bg-[#F7F7F4]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: Layers,
                title: 'Transparent Material Info',
                desc: 'Unit, composition, dimensions, and availability windows are required fields—never vague free text.',
              },
              {
                icon: Lock,
                title: 'Negotiation & Reservation',
                desc: 'Separate request negotiation from locked exchange stock using transactional MySQL row locks.',
              },
              {
                icon: Truck,
                title: 'Collection Coordination',
                desc: 'Shared pickup slot scheduling, dock address confirmation, and gate pass notes.',
              },
              {
                icon: FileCheck2,
                title: 'Verified Handover',
                desc: 'Both parties confirm actual handed-over quantities with optional uploaded receipt proofs.',
              },
            ].map((cap, idx) => {
              const Icon = cap.icon;
              return (
                <ScrollReveal key={cap.title} delay={idx * 0.06}>
                  <div className="rounded-xl border border-[#E2E4DE] bg-white p-6 h-full">
                    <Icon size={20} className="text-[#16A34A] mb-3" />
                    <h4 className="font-display text-base font-bold text-[#111413]">{cap.title}</h4>
                    <p className="text-xs sm:text-sm text-[#5B635E] mt-2 leading-relaxed">{cap.desc}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Business CTA */}
      <section className="py-20 bg-[#111413] text-white">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 text-center space-y-5">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold">
            Onboard your organization in under two minutes.
          </h2>
          <p className="text-sm sm:text-base text-[#A8B0AA]">
            Register as a Supplier, Buyer, or Network Verifier—or sign in with the seeded demo workspace accounts.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Button to="/register" variant="primary" size="lg">
              Register Organization <ArrowRight size={17} />
            </Button>
            <Button to="/login" variant="ghost" size="lg">
              Open Demo Workspace
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

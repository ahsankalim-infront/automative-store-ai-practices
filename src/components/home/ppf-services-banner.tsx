"use client";
import Link from "next/link";
import { AppImage as Image } from "@/components/ui/app-image";
import { motion } from "framer-motion";
import {
  Shield,
  Sparkles,
  Check,
  ArrowRight,
  Star,
  MapPin,
  Award,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeader, SectionViewAll } from "@/components/shared/section-header";
import { formatPrice } from "@/lib/utils";
import type { Service, ServiceType } from "@/types";

const SERVICE_VISUALS: Record<
  ServiceType,
  {
    icon: LucideIcon;
    accent: string;
    accentBg: string;
    gradient: string;
    tag: string;
    rating: string;
  }
> = {
  ppf: {
    icon: Shield,
    accent: "#3B82F6",
    accentBg: "bg-blue-500/20",
    gradient: "from-blue-950/95 via-blue-900/70 to-transparent",
    tag: "Most Popular",
    rating: "4.9",
  },
  ceramic: {
    icon: Sparkles,
    accent: "#F59E0B",
    accentBg: "bg-amber-500/20",
    gradient: "from-amber-950/95 via-amber-900/70 to-transparent",
    tag: "Premium",
    rating: "4.8",
  },
  detailing: {
    icon: Sparkles,
    accent: "#10B981",
    accentBg: "bg-emerald-500/20",
    gradient: "from-emerald-950/95 via-emerald-900/70 to-transparent",
    tag: "Premium",
    rating: "4.8",
  },
  tint: {
    icon: Shield,
    accent: "#6366F1",
    accentBg: "bg-indigo-500/20",
    gradient: "from-indigo-950/95 via-indigo-900/70 to-transparent",
    tag: "Popular",
    rating: "4.7",
  },
  installation: {
    icon: Shield,
    accent: "#D50000",
    accentBg: "bg-primary/20",
    gradient: "from-red-950/95 via-red-900/70 to-transparent",
    tag: "Expert",
    rating: "4.8",
  },
  inspection: {
    icon: Shield,
    accent: "#64748B",
    accentBg: "bg-slate-500/20",
    gradient: "from-slate-950/95 via-slate-900/70 to-transparent",
    tag: "Trusted",
    rating: "4.7",
  },
};

const highlights = [
  { icon: Award, label: "Certified Technicians" },
  { icon: MapPin, label: "5 Studio Locations" },
  { icon: Star, label: "50,000+ Happy Clients" },
];

function pickHomeServices(services: Service[]) {
  const popular = services.filter((s) => s.popular);
  const pool = popular.length >= 2 ? popular : services;
  return pool.slice(0, 2);
}

export function PPFServicesBanner({ services }: { services: Service[] }) {
  const displayServices = pickHomeServices(services);
  if (displayServices.length === 0) return null;

  return (
    <section className="relative py-16 sm:py-24 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a] via-secondary to-[#0a0a0a]" />
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: "radial-gradient(circle, #D50000 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-primary/10 blur-[120px] rounded-full pointer-events-none" />

      <div className="relative max-w-screen-xl mx-auto px-4 w-full min-w-0">
        <SectionHeader
          badge="Premium Services"
          title="Protect & Detail Your Vehicle"
          subtitle="Trusted by 50,000+ car owners across Pakistan. Certified technicians at dedicated dustfree studios."
          centered
          dark
          className="[&_h2]:text-white [&_p]:text-gray-400 mb-10 sm:mb-12"
        />

        <div className="flex flex-wrap justify-center gap-3 mb-10">
          {highlights.map(({ icon: Icon, label }) => (
            <span
              key={label}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-gray-300"
            >
              <Icon className="h-3.5 w-3.5 text-primary" />
              {label}
            </span>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-5 sm:gap-6">
          {displayServices.map((svc, i) => {
            const visual = SERVICE_VISUALS[svc.type] ?? SERVICE_VISUALS.ppf;
            const Icon = visual.icon;
            const features = svc.features.slice(0, 4);

            return (
              <motion.div
                key={svc.id}
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.12, duration: 0.5 }}
                className="group"
              >
                <div className="relative h-[300px] xs:h-[340px] sm:h-[420px] md:h-[460px] rounded-2xl sm:rounded-3xl overflow-hidden border border-white/10 hover:border-white/25 shadow-2xl hover:shadow-primary/10 transition-all duration-500 hover:-translate-y-1">
                  <Image
                    src={svc.image}
                    alt={svc.name}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />

                  <div className={`absolute inset-0 bg-gradient-to-t ${visual.gradient}`} />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/40 to-transparent" />

                  <div className="absolute top-5 left-5 right-5 flex items-start justify-between z-10">
                    <span
                      className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-white border"
                      style={{
                        backgroundColor: `${visual.accent}33`,
                        borderColor: `${visual.accent}55`,
                      }}
                    >
                      {svc.popular ? visual.tag : "Service"}
                    </span>
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md text-white text-xs font-semibold border border-white/10">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {visual.rating}
                    </span>
                  </div>

                  <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 z-10">
                    <div className="rounded-2xl bg-black/40 backdrop-blur-xl border border-white/10 p-5 sm:p-6">
                      <div className="flex items-start gap-4 mb-4">
                        <div
                          className={`h-12 w-12 rounded-xl ${visual.accentBg} backdrop-blur-sm flex items-center justify-center shrink-0 border border-white/10`}
                        >
                          <Icon className="h-5 w-5" style={{ color: visual.accent }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xl sm:text-2xl font-bold text-white mb-1 leading-tight">
                            {svc.name}
                          </h3>
                          <p className="text-gray-300 text-xs sm:text-sm leading-relaxed line-clamp-2">
                            {svc.description}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-2 mb-5">
                        {features.map((f) => (
                          <div key={f} className="flex items-center gap-2 text-xs text-gray-200">
                            <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                            <span className="truncate">{f}</span>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/10">
                        <div>
                          <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-0.5">
                            Starting from
                          </p>
                          <p className="text-xl sm:text-2xl font-black text-white">
                            {formatPrice(svc.priceFrom)}
                          </p>
                        </div>
                        <Button
                          size="md"
                          className="shadow-lg shadow-primary/25 shrink-0"
                          rightIcon={
                            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                          }
                          asChild
                        >
                          <Link href={`/services/book?service=${svc.slug}`}>Book Now</Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <SectionViewAll href="/services" label="All Services" centered dark />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 p-5 sm:p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm"
        >
          <div className="text-center sm:text-left">
            <p className="text-white font-semibold text-sm">Not sure which service you need?</p>
            <p className="text-gray-400 text-xs mt-0.5">
              Get a free consultation at any of our 5 studios nationwide.
            </p>
          </div>
          <div className="flex gap-3 shrink-0">
            <Button variant="outline" className="border-white/20 text-white hover:bg-white/10" asChild>
              <Link href="/services">Learn More</Link>
            </Button>
            <Button asChild>
              <Link href="/services/book">Free Consultation</Link>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

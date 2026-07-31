"use client";
import { motion } from "framer-motion";
import { Star, Quote } from "lucide-react";
import { SectionHeader } from "@/components/shared/section-header";
import type { Review } from "@/types";

const AVATAR_COLORS = [
  "bg-red-500",
  "bg-blue-500",
  "bg-emerald-500",
  "bg-purple-500",
  "bg-orange-500",
  "bg-pink-500",
];

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function mapReview(review: Review, index: number) {
  return {
    id: review.id,
    name: review.userName,
    rating: review.rating,
    text: review.body,
    product: review.title,
    initials: initialsFromName(review.userName),
    color: AVATAR_COLORS[index % AVATAR_COLORS.length],
  };
}

export function CustomerReviews({ reviews }: { reviews: Review[] }) {
  const items = reviews.slice(0, 6).map(mapReview);

  return (
    <section className="py-12 sm:py-16 md:py-20 bg-gray-50 dark:bg-gray-900/50">
      <div className="max-w-screen-xl mx-auto px-4 w-full min-w-0">
        <SectionHeader
          badge="Testimonials"
          title="What Our Customers Say"
          subtitle="Trusted by 20,000+ satisfied customers across Pakistan"
          centered
          className="text-center"
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 md:gap-8 mb-8 sm:mb-10 max-w-3xl mx-auto">
          {[
            { value: "4.7/5", label: "Average Rating" },
            { value: "20,000+", label: "Verified Reviews" },
            { value: "98%", label: "Satisfaction Rate" },
            { value: "18+", label: "Cities Served" },
          ].map((stat) => (
            <div key={stat.label} className="text-center min-w-0">
              <div className="text-lg sm:text-xl md:text-2xl font-black text-primary truncate">
                {stat.value}
              </div>
              <div className="text-[10px] sm:text-xs text-gray-500 leading-snug">{stat.label}</div>
            </div>
          ))}
        </div>

        {items.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-8">
            Customer reviews will appear here once verified purchases are submitted.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {items.map((review, i) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="bg-card rounded-2xl p-4 sm:p-5 border border-border hover:shadow-lg transition-all duration-300 relative min-w-0"
              >
                <Quote className="absolute top-4 right-4 h-7 w-7 sm:h-8 sm:w-8 text-gray-100 dark:text-gray-800" />
                <div className="flex items-center gap-3 mb-3 min-w-0">
                  <div
                    className={`h-9 w-9 sm:h-10 sm:w-10 rounded-full ${review.color} flex items-center justify-center text-white text-xs sm:text-sm font-bold shrink-0`}
                  >
                    {review.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm text-foreground truncate">{review.name}</p>
                  </div>
                  <div className="ml-auto flex items-center gap-0.5 shrink-0">
                    {Array.from({ length: review.rating }, (_, star) => (
                      <Star key={star} className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-3 line-clamp-4">
                  &ldquo;{review.text}&rdquo;
                </p>
                {review.product && (
                  <div className="text-xs text-primary font-medium bg-primary/5 px-2.5 py-1 rounded-full inline-block max-w-full truncate">
                    {review.product}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

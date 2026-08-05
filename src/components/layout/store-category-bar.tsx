"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Calendar, LayoutGrid } from "lucide-react";
import { CategoryLucideIcon } from "@/lib/icons/lucide-icon";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

const pillBase =
  "shrink-0 inline-flex items-center gap-2 px-3 sm:px-4 py-2 min-h-10 text-xs sm:text-sm font-semibold rounded-full border transition-all whitespace-nowrap snap-start";

function pillClass(active: boolean) {
  return cn(
    pillBase,
    active
      ? "bg-primary/10 text-primary border-primary/30 shadow-sm dark:bg-primary/15 dark:border-primary/35"
      : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:border-gray-300 dark:bg-gray-800/80 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-800 dark:hover:border-gray-500"
  );
}

export function StoreCategoryBar({ categories }: { categories: Category[] }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const activeCategory = pathname === "/products" ? searchParams.get("category") : null;
  const bookServiceActive = pathname.startsWith("/services");

  const sorted = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);

  const updateScrollFades = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    updateScrollFades();

    el.addEventListener("scroll", updateScrollFades, { passive: true });
    const ro = new ResizeObserver(updateScrollFades);
    ro.observe(el);

    return () => {
      el.removeEventListener("scroll", updateScrollFades);
      ro.disconnect();
    };
  }, [updateScrollFades, sorted.length]);

  if (sorted.length === 0) return null;

  const allActive = pathname === "/products" && !activeCategory;

  return (
    <div className="bg-gray-50/95 dark:bg-gray-900/95 border-y border-gray-200/80 dark:border-gray-800 sticky top-[var(--header-offset,3.5rem)] z-30 w-full min-w-0 backdrop-blur-sm">
      <div className="max-w-screen-xl mx-auto px-2 sm:px-4 py-2 sm:py-2.5 relative">
        {/* Right fade only when more content exists — never cover the first pill at scroll start */}
        {canScrollRight && (
          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-10 bg-gradient-to-l from-gray-50/95 to-transparent dark:from-gray-900/95 z-10 lg:hidden"
            aria-hidden
          />
        )}
        {canScrollLeft && (
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-6 sm:w-8 bg-gradient-to-r from-gray-50/95 to-transparent dark:from-gray-900/95 z-10 lg:hidden"
            aria-hidden
          />
        )}

        <div
          ref={scrollRef}
          className={cn(
            "relative z-0 flex items-center gap-2 sm:gap-2.5 overflow-x-auto scrollbar-hide",
            "justify-start lg:justify-center",
            "snap-x snap-mandatory scroll-px-2 sm:scroll-px-4",
            "pl-0.5 pr-0.5 sm:pl-1 sm:pr-1",
            "[-webkit-overflow-scrolling:touch]"
          )}
        >
          <Link href="/products" className={pillClass(allActive)}>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden />
            </span>
            <span className="hidden xs:inline">All Products</span>
            <span className="xs:hidden">All</span>
          </Link>

          {sorted.map((cat) => {
            const active = activeCategory === cat.slug;
            return (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className={pillClass(active)}
                title={cat.name}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                    active
                      ? "bg-primary/10 text-primary"
                      : "bg-gray-100 text-gray-600 dark:bg-gray-700/80 dark:text-gray-300"
                  )}
                >
                  <CategoryLucideIcon name={cat.icon} className="h-3.5 w-3.5" />
                </span>
                <span>{cat.name}</span>
              </Link>
            );
          })}

          <Link
            href="/services/book"
            className={cn(
              pillBase,
              bookServiceActive
                ? "bg-primary/10 text-primary border-primary/30 dark:bg-primary/15"
                : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50 dark:bg-gray-800/80 dark:text-gray-200 dark:border-gray-600"
            )}
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Calendar className="h-3.5 w-3.5" aria-hidden />
            </span>
            <span className="hidden sm:inline">Book Service</span>
            <span className="sm:hidden">Book</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

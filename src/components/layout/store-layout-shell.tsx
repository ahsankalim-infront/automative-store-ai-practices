"use client";

import { Suspense } from "react";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { WhatsAppFloatingButton } from "@/components/layout/whatsapp-floating-button";
import { AiShopAssistant } from "@/components/layout/ai-shop-assistant";
import { StoreCategoryBar } from "@/components/layout/store-category-bar";
import { StorePageTransition } from "@/components/motion/page-transition";
import type { Category } from "@/types";

interface StoreLayoutShellProps {
  categories: Category[];
  children: React.ReactNode;
}

/** Store chrome + animated main — single layout entry for the storefront. */
export function StoreLayoutShell({ categories, children }: StoreLayoutShellProps) {
  return (
    <div className="flex flex-col min-h-screen min-w-0 overflow-x-hidden bg-background [--header-offset:3.5rem] sm:[--header-offset:4rem] lg:[--header-offset:6.375rem]">
      <AnnouncementBar />
      <Header categories={categories} />

      <Suspense fallback={null}>
        <StoreCategoryBar categories={categories} />
      </Suspense>

      <StorePageTransition>
        <main id="main-content" className="flex-1 w-full min-w-0 lg:pb-0">
          {children}
        </main>
      </StorePageTransition>

      <div className="pb-[calc(4.25rem+env(safe-area-inset-bottom,0px))] lg:pb-0">
        <Footer />
      </div>

      <WhatsAppFloatingButton />
      <AiShopAssistant />
    </div>
  );
}

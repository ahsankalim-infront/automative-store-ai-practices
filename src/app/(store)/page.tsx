import { JsonLdOrganization } from "@/components/seo/json-ld-organization";
import { HomePageContent } from "@/components/home/home-page-content";
import { PromotionPopupModal } from "@/components/promotion/promotion-popup-modal";
import { CarGameLauncher } from "@/components/game/car-game-launcher";
import { SIGNATURE_CATEGORY_SLUGS } from "@/lib/brand/signature-categories";
import { getHomeLayout } from "@/lib/home-layout/config";
import { getHomeBundleOffersData } from "@/lib/bundles";
import { getHeroSlides } from "@/lib/hero-slides";
import {
  getProducts,
  getCategories,
  getBrands,
  getVehicleMakes,
  getBlogPosts,
  getPromotionPopup,
  getReviews,
  getServices,
} from "@/lib/api/server";
import { buildPageMetadata } from "@/lib/seo/metadata";
import type { Metadata } from "next";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("home");
}

export default async function HomePage() {
  const [
    layout,
    categories,
    brands,
    vehicleMakes,
    blogPosts,
    bundleData,
    heroSlides,
    promotionPopup,
    reviews,
    services,
    featuredFromApi,
    bestSellersFromApi,
    newArrivalsFromApi,
    flashFromApi,
    catalogSample,
    signatureResults,
  ] = await Promise.all([
    getHomeLayout(),
    getCategories(),
    getBrands(),
    getVehicleMakes(),
    getBlogPosts(),
    getHomeBundleOffersData(),
    getHeroSlides(),
    getPromotionPopup(),
    getReviews(),
    getServices(),
    getProducts({ featured: "true", limit: "12" }),
    getProducts({ bestseller: "true", limit: "12" }),
    getProducts({ new: "true", limit: "12" }),
    getProducts({ flashSale: "true", limit: "12" }),
    getProducts({ limit: "12" }),
    Promise.all(
      SIGNATURE_CATEGORY_SLUGS.map((slug) => getProducts({ category: slug, limit: "20" }))
    ),
  ]);

  const signaturePool = signatureResults.flat();
  const signatureProducts = signaturePool.filter((p) =>
    SIGNATURE_CATEGORY_SLUGS.includes(p.categorySlug as (typeof SIGNATURE_CATEGORY_SLUGS)[number])
  );
  const featuredProducts =
    signatureProducts.length > 0
      ? signatureProducts.filter((p) => p.isFeatured)
      : featuredFromApi;
  const bestSellers = bestSellersFromApi;
  const newArrivals = newArrivalsFromApi;
  const flashProducts = flashFromApi;
  const saleProducts =
    flashProducts.length > 0 ? flashProducts : catalogSample.slice(0, 4);

  return (
    <>
      <JsonLdOrganization />
      {promotionPopup && <PromotionPopupModal popup={promotionPopup} />}
      <CarGameLauncher />
      <HomePageContent
        layout={layout}
        data={{
          featuredProducts:
            featuredProducts.length > 0 ? featuredProducts : catalogSample.slice(0, 8),
          bestSellers: bestSellers.length > 0 ? bestSellers : catalogSample.slice(0, 8),
          newArrivals: newArrivals.length > 0 ? newArrivals : catalogSample.slice(0, 8),
          saleProducts,
          categories,
          brands,
          vehicleMakes,
          blogPosts,
          bundleSection: bundleData.section,
          bundleOffers: bundleData.offers,
          heroSlides,
          reviews,
          services,
        }}
      />
    </>
  );
}

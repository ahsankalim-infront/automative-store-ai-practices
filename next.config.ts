import type { NextConfig } from "next";
import { buildNextImageConfig } from "./src/lib/images/config";

const DEFAULT_BACKEND_URL = "https://api.shahzadposhishhouse.com";

const backendUrl = (
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  DEFAULT_BACKEND_URL
).replace(/\/$/, "");

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  images: buildNextImageConfig(),
  async rewrites() {
    return [
      // Uploaded media lives on Express: backend/public/uploads
      {
        source: "/uploads/:path*",
        destination: `${backendUrl}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;

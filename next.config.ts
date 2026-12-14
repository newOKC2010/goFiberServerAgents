import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // อนุญาต dev resources เมื่อเข้าผ่าน IP เครื่องใน LAN (เช่น http://10.10.11.12:3000)
  allowedDevOrigins: ["10.10.11.12"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

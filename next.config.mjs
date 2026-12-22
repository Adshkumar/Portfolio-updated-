import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  turbopack: {
    root: projectRoot,
  },
  images: {
    unoptimized: true,
  },
  // Remove trailing slash for cleaner URLs
  trailingSlash: false,
};

export default nextConfig;

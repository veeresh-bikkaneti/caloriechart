import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Repo root also has a package-lock.json (legacy Vite app); pin the workspace
  // root here so Next resolves modules + .env.local from this dir, not root.
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;

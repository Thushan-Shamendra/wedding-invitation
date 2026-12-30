import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    // Local .env files are not uploaded to Vercel. Keep public and admin
    // requests connected to the deployed API when no override is configured.
    NEXT_PUBLIC_API_URL:
      process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "") ||
      (process.env.NODE_ENV === "production"
        ? "https://wedding-invitation-delta-self.vercel.app/api"
        : "http://localhost:5000/api"),
    NEXT_PUBLIC_APP_URL:
      process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
      (process.env.NODE_ENV === "production"
        ? "https://wedding-invitation-dto2.vercel.app"
        : "http://localhost:3000"),
  },
  async rewrites() {
    return ["home", "couple", "details", "venue", "schedule", "rsvp"].map(
      (section) => ({
        source: `/${section}`,
        destination: "/",
      })
    );
  },
};

export default nextConfig;

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bhakti Balance",
    short_name: "Bhakti",
    description: "A gentle discernment tool for a balanced devotional life.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f5f5f0",
    theme_color: "#f5f5f0",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icon-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Morning check-in",
        short_name: "Morning",
        description: "Log japa, attention and morning program",
        url: "/?moment=Morning",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Evening wrap-up",
        short_name: "Evening",
        description: "Log energy, overwhelm and recovery",
        url: "/?moment=Evening",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Log service",
        short_name: "Service",
        description: "Quickly log a service activity",
        url: "/?moment=Activity",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}

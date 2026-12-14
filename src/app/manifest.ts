import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bem Cabin Systems",
    short_name: "Bem",
    description:
      "Cabin operations, crew coordination, and supplier management for executive aviation.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F5F0",
    theme_color: "#F7F5F0",
    icons: [
      {
        src: "/bem-icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/bem-icon.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Relative base so the same build works at any path — GitHub Pages
// project sites (/<repo>/) and the local server alike.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
});

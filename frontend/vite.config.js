import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // The backend only accepts requests from this origin (FRONTEND_ORIGIN),
    // so fail loudly instead of silently moving to another port.
    port: 5173,
    strictPort: true,
  },
});

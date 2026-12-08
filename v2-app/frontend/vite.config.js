import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Keep in sync with the dev-server default in app.py.
const flaskPort = process.env.FLASK_PORT || "5001";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": `http://127.0.0.1:${flaskPort}`,
    },
  },
});

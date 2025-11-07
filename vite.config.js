import { defineConfig } from "vite";

console.log(process.env.BACKEND_URL);

export default defineConfig({
    base: "/",
    server: {
        proxy: {
            "/api": {
                target: "http://localhost:3000",
                changeOrigin: true,
            },

            "/socket.io": {
                target: "ws://localhost:3000",
                ws: true,
                rewriteWsOrigin: true,
            },
        },
    },
    build: {
        outDir: "dist",
        emptyOutDir: true,
    },
});

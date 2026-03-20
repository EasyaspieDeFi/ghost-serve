import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        phantom: "#0B0B0B",
        ghost: "#F8F9FA",
        cyan: "#00D4FF",
        warning: "#FF2E63"
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(0, 212, 255, 0.32), 0 14px 40px rgba(0, 212, 255, 0.22)"
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" }
        }
      },
      animation: {
        float: "float 4s ease-in-out infinite"
      }
    }
  },
  plugins: []
};

export default config;

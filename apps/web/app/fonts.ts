import localFont from "next/font/local";

// Built by fonts/build.sh
export const display = localFont({
  src: "../fonts/display.woff2",
  weight: "800",
  variable: "--font-anek",
  fallback: ["system-ui", "sans-serif"],
});

export const body = localFont({
  src: "../fonts/body.woff2",
  weight: "400 700",
  variable: "--font-schibsted",
  fallback: ["system-ui", "sans-serif"],
});

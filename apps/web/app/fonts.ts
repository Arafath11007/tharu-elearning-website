import localFont from "next/font/local";

// Built by fonts/build.sh
export const display = localFont({
  src: "../fonts/display.woff2",
  weight: "700",
  variable: "--font-bricolage-display",
  fallback: ["system-ui", "sans-serif"],
});

export const heading = localFont({
  src: "../fonts/heading.woff2",
  weight: "600",
  variable: "--font-bricolage-heading",
  fallback: ["system-ui", "sans-serif"],
});

// The name must match the @font-face for ₹ in globals.css.
export const InstrumentSans = localFont({
  src: "../fonts/body.woff2",
  weight: "400 700",
  variable: "--font-instrument",
  fallback: ["system-ui", "sans-serif"],
  declarations: [{ prop: "font-family", value: "InstrumentSans" }],
});

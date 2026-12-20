import "./globals.css";

export const metadata = {
  title: "Alpha Flow Trend Radar",
  description: "Real social posts via Monid, answered as a screen by OpenUI — no wall of chat text.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

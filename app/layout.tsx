import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aegis SOC — Security Operations Simulator",
  description:
    "A local-first SOC simulator for mastering EDR, XDR, SIEM, and SOAR operations. Investigate malicious processes, contain incidents, hunt threats, and complete a 30-day academy.",
  applicationName: "Aegis SOC",
  keywords: ["SOC", "EDR", "XDR", "SIEM", "SOAR", "threat hunting", "incident response", "cybersecurity training"],
};

export const viewport: Viewport = {
  themeColor: "#060b10",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <Script id="aegis-theme" strategy="beforeInteractive">
          {`(function(){try{var t=localStorage.getItem('aegis.theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t;}}catch(e){}})();`}
        </Script>
        {children}
      </body>
    </html>
  );
}

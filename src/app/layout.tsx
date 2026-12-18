import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next"
import Script from "next/script";
import "./globals.css";
import { CartProvider } from "@/lib/cart-context";
import { Banner } from "@/components/Banner"
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AttributionCapture } from "@/components/AttributionCapture";
import { SITE_URL } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "San Rancho", template: "%s | San Rancho" },
  description: "San Rancho - minimalist tees commemorating cults, camps and exclusive communities",
  openGraph: {
    siteName: "San Rancho",
    type: "website",
    // Default share image; product pages set their own.
    images: ["/hero/sweatshirts.jpg"],
  },
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "San Rancho",
  url: SITE_URL,
  logo: `${SITE_URL}/san-rancho-logo.svg`,
  description: "Irreverent cult-themed tees, hoodies & accessories inspired by American religious movements. Printed on demand, free US shipping.",
  email: "sup@sanrancho.com",
  // Mirrors the returns section of /terms: made to order, no change-of-mind returns.
  hasMerchantReturnPolicy: {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "US",
    returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationSchema).replace(/</g, "\\u003c"),
          }}
        />
        <CartProvider>
          <Banner><p>Free Shipping on all US Orders.</p></Banner>

          <Header />
          {children}
          <Footer />
        </CartProvider>
        <AttributionCapture />
        <Analytics />
        <SpeedInsights />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-D1V44L78Q7"
          strategy="afterInteractive"
        />
        <Script id="google-tag" strategy="beforeInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-D1V44L78Q7');
          `}
        </Script>
      </body>
    </html>
  );
}

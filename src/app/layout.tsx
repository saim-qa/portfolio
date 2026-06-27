import type { Metadata } from "next";
import { JetBrains_Mono, DM_Sans } from "next/font/google";
import "./globals.css";
import ScrollProgress from "@/components/ScrollProgress";
import BackToTop from "@/components/BackToTop";

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  weight: ["300", "400", "500", "600", "700", "800"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Saim Abdul Qudoos | Senior QA Engineer",
  description:
    "Senior QA Engineer with 5+ years in test automation, API validation, RBAC/security testing, and CI/CD integration across enterprise SaaS and government systems.",
  keywords: [
    "QA Engineer",
    "Test Automation",
    "Cypress",
    "Selenium",
    "API Testing",
    "Software Testing",
    "DevOps",
    "RBAC Testing",
  ],
  authors: [{ name: "Saim Abdul Qudoos", url: "https://linkedin.com/in/saimabdulqudoos" }],
  openGraph: {
    title: "Saim Abdul Qudoos | Senior QA Engineer",
    description:
      "Senior QA Engineer with 5+ years in automation, API testing, and enterprise systems. Reduced defects 35%, accelerated regression 70%.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Saim Abdul Qudoos | Senior QA Engineer",
    description:
      "Senior QA Engineer with 5+ years in automation, API testing, and enterprise systems.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jetbrainsMono.variable} ${dmSans.variable}`}
    >
      <body className="bg-background text-white antialiased font-sans overflow-x-hidden">
        <ScrollProgress />
        {children}
        <BackToTop />
      </body>
    </html>
  );
}

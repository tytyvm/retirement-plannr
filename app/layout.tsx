import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { RetirementProvider } from "@/lib/context/RetirementContext";

export const metadata: Metadata = {
  title: "RetireWise - Retirement Projection",
  description: "Plan your retirement with confidence. Visualize your financial future.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased">
        <RetirementProvider>
          <div className="flex h-screen bg-slate-950">
            <Sidebar />
            <div className="flex-1 flex flex-col overflow-hidden">
              <Header />
              <main className="flex-1 overflow-y-auto">
                {children}
              </main>
            </div>
          </div>
        </RetirementProvider>
      </body>
    </html>
  );
}

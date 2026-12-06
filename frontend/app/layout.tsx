import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "EDLBE STORE | متجر شحن الألعاب الفوري",
  description: "شحن شدات ببجي وجواهر فري فاير والألعاب عبر شام كاش و USDT و USDC",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", backgroundColor: "#0b0f19", color: "#f8fafc" }}>
        {children}
      </body>
    </html>
  );
}

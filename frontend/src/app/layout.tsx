import "./globals.css";
export const metadata = { title: "Hirewise | AI Recruitment", description: "AI-assisted recruitment workspace" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

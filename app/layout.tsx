import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Magpie AI Agent — 极简多模态智能工作台',
  description:
    '面向 Magpie 服务端模型的超轻量网页端 AI Agent 工作台，全客户端绘制与极简光晕交互。',
  openGraph: {
    title: 'Magpie AI Agent — 极简多模态智能工作台',
    description:
      '面向 Magpie 服务端模型的超轻量网页端 AI Agent 工作台，全客户端绘制与极简光晕交互。',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Magpie AI Agent',
    description:
      '面向 Magpie 服务端模型的超轻量网页端 AI Agent 工作台，全客户端绘制与极简光晕交互。',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#06070A',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="zh-CN"
      className={`dark ${jakarta.variable} ${jetbrains.variable}`}
      suppressHydrationWarning
    >
      <body
        className="font-sans antialiased bg-[#06070A] text-slate-100 selection:bg-sky-400/20 selection:text-sky-200"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}

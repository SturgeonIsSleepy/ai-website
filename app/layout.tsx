import type { Metadata, Viewport } from 'next';
import {
  Plus_Jakarta_Sans,
  Manrope,
  JetBrains_Mono,
  Noto_Sans_SC,
} from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap',
});

const notoSansSC = Noto_Sans_SC({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-sc',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Magpie AI Agent — 智能对话、工具调用与图像生成工作台',
  description:
    '面向 Magpie 服务端模型的下一代网页端 AI Agent 预览工作台，集成多轮流式对话、可视化工具调用与图像生成工坊。',
  openGraph: {
    title: 'Magpie AI Agent — 智能对话、工具调用与图像生成工作台',
    description:
      '面向 Magpie 服务端模型的下一代网页端 AI Agent 预览工作台，集成多轮流式对话、可视化工具调用与图像生成工坊。',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Magpie AI Agent',
    description:
      '面向 Magpie 服务端模型的网页端 AI Agent 预览工作台，支持对话、工具调用与图像生成。',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F7F8FA' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0E14' },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="zh-CN"
      className={`dark ${jakarta.variable} ${manrope.variable} ${jetbrains.variable} ${notoSansSC.variable}`}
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

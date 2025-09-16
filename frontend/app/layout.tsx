import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import ThemeToggle from '@/components/ThemeToggle'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: '匿名排序投票',
  description: '一个简洁美观的匿名排序投票应用',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className={inter.className}>
        {/* Prevent theme flash: set class before paint based on localStorage or system */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function(){
                try {
                  var stored = localStorage.getItem('theme');
                  var systemDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
                  var useDark = stored === 'dark' || (stored === null || stored === 'system') && systemDark;
                  if (useDark) { document.documentElement.classList.add('dark'); }
                } catch (e) {}
              })();
            `,
          }}
        />
        <div className="min-h-screen">
          <header className="py-4">
            <div className="max-w-4xl mx-auto px-4 flex justify-end">
              <ThemeToggle />
            </div>
          </header>
          <main className="flex-1">
            {children}
          </main>
  
        </div>
      </body>
    </html>
  )
}

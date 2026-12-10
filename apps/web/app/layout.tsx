import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from './components/Navbar';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'CasaFinder - Encuentra tu casa ideal',
  description: 'Portal de búsqueda de viviendas y oportunidades inmobiliarias cerca de Arroyomolinos y alrededores en un radio de 25 km.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className={`${inter.className} min-h-screen bg-background text-foreground flex flex-col antialiased`}>
        <Navbar />
        <main className="flex-1">
          {children}
        </main>
      </body>
    </html>
  );
}

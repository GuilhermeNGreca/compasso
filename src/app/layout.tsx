import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Compasso',
  description: 'Gestão para escolas de dança',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

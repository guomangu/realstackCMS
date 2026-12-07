import type { ReactNode } from 'react';
import { ScrollViewStyleReset } from 'expo-router/html';

export default function RootHtml({ children }: { children: ReactNode }) {
  return <html lang="fr">
    <head>
      <meta charSet="utf-8" />
      <meta name="description" content="RealStackCMS — Studio éditorial et gestion de contenu." />
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    </head>
    <body>
      <ScrollViewStyleReset />
      {children}
    </body>
  </html>;
}

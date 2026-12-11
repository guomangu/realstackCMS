import type { ReactNode } from 'react';
import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';

type RootHtmlProps = { children: ReactNode; pathname?: string };

export default function RootHtml({ children, pathname = '/' }: RootHtmlProps) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  const studioRoute = pathname === '/studio' || pathname.startsWith('/studio/');
  const routeHasInitialTitle = pathname === '/' || pathname === '/login' || pathname === '/studio';

  return <html {...htmlAttributes} lang="fr">
    <head>
      <meta charSet="utf-8" />
      <meta name="description" content="RealStackCMS — Studio éditorial et gestion de contenu." />
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <ScrollViewStyleReset />
      {!routeHasInitialTitle ? <title>RealStackCMS</title> : null}
      {studioRoute ? <meta name="robots" content="noindex, nofollow" /> : null}
      {headNodes}
    </head>
    <body {...bodyAttributes}>
      {children}
      {bodyNodes}
    </body>
  </html>;
}

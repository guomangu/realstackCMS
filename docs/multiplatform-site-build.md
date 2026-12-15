# Créer le Web, iOS et Android pour un site

Le frontend Expo du CMS peut être configuré pour un site publié. Le même contenu CMS alimente les trois cibles. Le build configuré ouvre ce site à `/` et masque les parcours Studio de l’application. Le CMS non configuré conserve son interface d’administration habituelle.

## Préparer le site

Suivez le [démarrage agent](./agent-project-quickstart.md) pour créer le blueprint avec `realstack project init`, exécuter `blueprint apply --dry-run` puis, après validation, `blueprint apply`. Vérifiez que le site et sa page `/` sont publiés. Le slug utilisé ci-dessous doit correspondre au site du CMS.

Travaillez dans un checkout ou une branche dédiée au site pour conserver une configuration et des adaptations indépendantes. Depuis la racine du dépôt CMS, créez la configuration publique une seule fois.

```bash
node scripts/create-site-build.mjs --slug mon-site --name "Mon site" \
  --api-origin https://api.monsite.fr \
  --ios-id com.monsite.app --android-id com.monsite.app
```

Le fichier `frontend/site-build.json` contient des identifiants publics. La commande refuse de remplacer un fichier existant. Vérifiez ce fichier avant de le versionner. L’origine HTTPS doit atteindre l’API du CMS. Pour un Web hébergé sur une autre origine, ajoutez son origine à `CORS_ORIGINS` côté API et vérifiez les règles du proxy. Le domaine du CMS peut être configuré selon le [guide des domaines](./root-domain.md).

## Exporter les applications

Depuis `frontend`, après installation des dépendances du dépôt avec `npm ci` à sa racine.

```bash
npm run build
npx expo export --platform ios --output-dir dist/ios
npx expo export --platform android --output-dir dist/android
# Export groupé des trois cibles dans un dossier distinct
npx expo export --platform all --output-dir dist/universal
```

`npm run build` produit le site Web et sa coquille de secours pour les routes profondes. Configurez l’hébergeur statique pour servir les fichiers existants puis `spa-fallback.html` aux routes publiques inconnues. L’export natif contient les bundles JavaScript et les ressources nécessaires au processus de compilation. Pour obtenir des applications installables signées, utilisez les profils EAS fournis.

```bash
# Après configuration du projet EAS et des comptes de signature
npx eas-cli build --platform all --profile production
# Profil de distribution interne pour les essais
npx eas-cli build --platform all --profile preview
```

EAS requiert un compte Expo et un projet associé. L’identifiant EAS peut être fourni à la création avec `--eas-project-id`. La signature iOS pour appareil exige les droits Apple appropriés et un profil de provisionnement. Android utilise un keystore. Les commandes EAS lancent un service cloud et peuvent entraîner des coûts. La soumission aux stores reste une opération distincte.

## Adapter le code

Les agents peuvent modifier le blueprint dans le dossier du projet et le code du frontend dans le checkout dédié. Pour une interface propre au site, utilisez le registre de personnalisations sous `frontend/src/site-customizations/` et associez le composant au slug. Conservez les composants partagés dans `frontend/src/cms/` pour préserver les autres sites. Relancez le typecheck et les exports après chaque changement.

Par exemple, créez `frontend/src/site-customizations/mon-site.tsx` avec un composant compatible avec `SiteCustomization`.

```tsx
import { Text, View } from 'react-native'
import type { SiteCustomization } from './registry'

const MonSite: SiteCustomization = ({ rendered, fallback }) => (
  <View style={{ flex: 1 }}>
    <Text>{rendered.site.name}</Text>
    {fallback}
  </View>
)

export default MonSite
```

Importez ensuite ce composant dans `registry.ts` et ajoutez `'mon-site': MonSite` à `siteCustomizations`. Le registre utilise des imports statiques pour que Metro inclue les composants. La propriété `fallback` contient le rendu CMS habituel. Le composant reçoit aussi `rendered` pour adapter une page précise.

Références consultées le 15 décembre 2026 pour Expo SDK 58 et EAS Build. Voir [Expo CLI](https://docs.expo.dev/more/expo-cli/), [profils EAS](https://docs.expo.dev/build/eas-json/) et [premier build et signature](https://docs.expo.dev/build/setup/).

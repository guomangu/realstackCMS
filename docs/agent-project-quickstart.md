# Démarrer un projet avec un agent

## Installer le CMS

Clonez le dépôt GitHub de votre choix et démarrez la stack depuis sa racine.

```bash
git clone https://github.com/guomangu/realstackCMS.git
cd realstackCMS
./start.sh
```

Le script affiche les adresses du site, de Studio et de l’API. Terminez l’amorçage du compte administrateur dans Studio. Le guide de production du [README](../README.md) couvre les secrets, HTTPS et les sauvegardes.

## Préparer le dossier du projet

Depuis un autre terminal, indiquez le chemin du CLI et l’URL de l’API affichée au démarrage. Fournissez au processus un jeton autorisé à lire le plan IA (`ai:read`) et à appliquer un blueprint (`blueprint:apply`). Conservez le jeton dans votre gestionnaire de secrets ou dans la variable d’environnement `REALSTACK_API_TOKEN`. Il ne doit pas être ajouté à Git.

```bash
export REALSTACK_CLI="/chemin/vers/realstackCMS/packages/cli/bin/realstack.mjs"
export REALSTACK_API_URL="http://localhost:3000"
# REALSTACK_API_TOKEN est fourni par votre gestionnaire de secrets
node "$REALSTACK_CLI" project init mon-projet --slug mon-projet --preset blog --name "Mon projet"
cd mon-projet
```

Les presets disponibles sont `blog`, `ecommerce`, `saas`, `community`, `portfolio` et `directory`. L’initialisation compile le preset et prépare les fichiers locaux, avec une page d’accueil Canvas à `/` si le preset ne fournit pas déjà cette page. Elle ne modifie aucun site distant. Le dossier contient les instructions `AGENTS.md`, le blueprint, la configuration et les exclusions Git.

## Travailler avec l’agent

Ouvrez ce dossier dans votre agent de développement. Demandez-lui de lire `AGENTS.md`, de personnaliser le blueprint et de vérifier le plan avant de le publier. Le jeton reste disponible dans son environnement si l’agent doit contacter l’API.

```bash
node "$REALSTACK_CLI" blueprint apply --dry-run
# Après vérification du plan et accord pour modifier le CMS
node "$REALSTACK_CLI" blueprint apply
```

La commande d’application peut créer ou modifier le site ciblé et publier les pages et contenus marqués `published` dans le blueprint. Utilisez un jeton limité et vérifiez le slug avant l’application. Le compte doit disposer des droits nécessaires pour créer un site si celui-ci n’existe pas encore.

Dans Studio, publiez les pages souhaitées et configurez le domaine selon le [guide des domaines](./root-domain.md). Les contenus publiés sont alors accessibles à la racine du domaine vérifié et Studio reste disponible sur `/studio`.

Le dossier peut être versionné dans votre propre dépôt Git. Vérifiez `git status` avant tout commit et ne publiez aucun secret. Les fichiers peuvent être adaptés par l’agent aux besoins du projet.

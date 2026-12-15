# Exploitation en production

## Préparer l’installation

Prévoir un hôte avec Podman Compose 1.6 ou Docker Compose 2.24.4+, Node.js 22.13+ ou 24, et suffisamment d’espace pour les images, PostgreSQL, Redis, les médias et les sauvegardes. Le lanceur utilise le projet `realstackcms-prod`. Réserver les ports HTTP et HTTPS de Caddy et orienter le DNS public de `CMS_ADMIN_HOST` vers l’hôte. Vérifier les règles de pare-feu, l’accès sortant à l’autorité ACME et au relais e-mail. Pour les domaines supplémentaires, vérifier leur propriété et leur résolution DNS avant de les activer.

Créer un fichier d’environnement dédié hors du checkout avec des permissions limitées à l’opérateur. Le format est `NOM=valeur` littéral, sans interpolation. Renseigner les variables décrites dans le [README racine](../README.md). Générer des secrets aléatoires indépendants pour `AUTH_SECRET` et `EMAIL_WEBHOOK_SECRET`. Le mot de passe PostgreSQL et les deux autres éléments du tuple doivent utiliser uniquement `[A-Za-z0-9._~-]`. Configurer `EMAIL_PROVIDER=webhook`, un relais HTTPS public de confiance et vérifier sa signature selon le [README backend](../backend/README.md). Ne jamais committer le fichier ni afficher les valeurs dans les journaux.

OIDC est désactivé en production. Laisser `OIDC_*` et `CMS_INTERNAL_SECRET` vides. Si `CMS_PREVIEW_TOKEN` est configuré, utiliser un secret fort et le transmettre uniquement aux clients autorisés. Pour le premier compte, configurer temporairement un `CMS_BOOTSTRAP_ADMIN_TOKEN` fort, créer le compte depuis Studio, puis retirer le jeton du fichier et relancer le profil. Les comptes suivants passent par une invitation nominative.

Préparer `CMS_PROD_DATA_DIR` hors du checkout avec les sous-répertoires `postgres`, `redis` et `media`. Adapter propriétaires, permissions et labels SELinux aux conteneurs. Les commandes de préparation et de vérification figurent dans le [README backend](../backend/README.md). Vérifier que ce chemin dispose d’une sauvegarde indépendante.

## Vérifier et démarrer

```bash
node scripts/compose-prod.mjs --env-file /chemin/production.env check
node scripts/compose-prod.mjs --env-file /chemin/production.env build
node scripts/compose-prod.mjs --env-file /chemin/production.env up
node scripts/compose-prod.mjs --env-file /chemin/production.env ps
```

Ajouter `--engine docker` avant l’action pour Docker. Le contrôle vérifie la syntaxe de la configuration sans contacter les services. Après démarrage, vérifier `https://<CMS_ADMIN_HOST>/health`, le certificat, le statut des services et une connexion Studio. Tester l’envoi d’un e-mail avec une adresse de test. Surveiller les erreurs applicatives, l’espace disque, les renouvellements TLS et les files de traitement. Les sorties Compose sont masquées par le lanceur. Consulter les journaux du moteur avec les droits appropriés et expurger les données sensibles avant partage.

## Sauvegarde et restauration

Avant toute mise à jour, sauvegarder PostgreSQL au format personnalisé, les médias, les données Redis utiles et les volumes Caddy nécessaires. Identifier les conteneurs du projet avec le moteur, puis exécuter `pg_dump -Fc` dans le conteneur PostgreSQL avec le nom d’utilisateur et de base configurés. Stocker les sauvegardes chiffrées hors de l’hôte, avec une politique de rétention et un contrôle d’intégrité. Le [README base de données](../database/README.md) décrit les commandes PostgreSQL. Pour les données en cours d’écriture, prévoir une fenêtre de maintenance ou une méthode de sauvegarde cohérente entre base et fichiers.

Tester la restauration dans un environnement isolé avant de l’utiliser en production. Vérifier les versions des extensions PostGIS et pgvector, les migrations, les droits et les médias. La restauration avec `pg_restore --clean` supprime des objets existants. Confirmer la cible et disposer d’une sauvegarde vérifiée avant toute restauration destructive.

## Mise à jour et retour arrière

Enregistrer le commit et les versions d’images en service, effectuer la sauvegarde et vérifier la restauration. Exécuter `check`, construire les images de la version choisie, puis `up`. Vérifier santé, TLS et parcours de connexion après le changement. En cas d’échec, arrêter les services si nécessaire avec `down`, revenir au commit validé et reconstruire avec le même fichier d’environnement. Si une migration rend l’ancienne version incompatible, restaurer d’abord une sauvegarde cohérente de la base et des médias selon la procédure testée. Ne pas supprimer les volumes pour un simple retour de version.

Les options des volumes nommés restent liées à leur chemin source. Un changement de `CMS_PROD_DATA_DIR` nécessite une migration explicite des données et la recréation contrôlée des volumes concernés après sauvegarde. Vérifier leur source avant de redémarrer. Prévoir une rotation des secrets et révoquer les sessions ou identifiants concernés en cas de fuite.

## Validation continue

La CI contrôle une configuration synthétique, audite les dépendances de production et construit les images sans déploiement. Elle bloque les vulnérabilités des dépendances backend/harvester et les niveaux élevés ou critiques sur l’ensemble des workspaces. Les alertes modérées du frontend liées aux outils Expo doivent être suivies lors des mises à jour de la chaîne de compilation. Le frontend de production sert un export statique.

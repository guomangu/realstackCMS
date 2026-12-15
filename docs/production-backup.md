# Sauvegarde et reprise de production

## Prérequis

- Linux, Node.js compatible avec le projet, Podman Compose ou Docker Compose récent.
- Un fichier de production explicite, protégé en lecture par l’opérateur. Valider sa configuration avec `node scripts/compose-prod.mjs --env-file /chemin/prod.env check`.
- `CMS_PROD_DATA_DIR` doit désigner le chemin canonique dédié à cette instance. Les dossiers `postgres`, `redis` et `media` doivent exister et être accessibles à l’opérateur et aux conteneurs. Sous SELinux, appliquer durablement le type `container_file_t` aux données avec la politique de l’hôte. Vérifier les UID et permissions du moteur rootless.
- Le répertoire parent de la sauvegarde doit exister hors du checkout et des données de production. Prévoir un espace suffisant et un stockage chiffré.
- Les scripts couvrent le stockage local des médias. Ils refusent S3. Pour S3, utiliser les versions ou snapshots du fournisseur, coordonnés avec l’arrêt des écritures PostgreSQL et la vérification des objets.

## Sauvegarder

Mettre le trafic en maintenance et arrêter les autres écrivains, y compris les accès SQL directs. L’option `--stop-writers` autorise l’arrêt temporaire des conteneurs backend et harvester. Le script redémarre ceux qui étaient actifs au départ, même après une erreur récupérable.

```bash
node scripts/backup-prod.mjs --env-file /chemin/prod.env \
  --output /sauvegardes/instance-20261215 --stop-writers
```

Le dossier de destination doit être absent. Le script contrôle les sources des volumes, produit un `pg_dump` au format custom, copie les médias et écrit `manifest.json` avec les tailles et SHA-256. Le manifeste est écrit en dernier. Un dossier incomplet après échec doit être examiné puis retiré manuellement avant une nouvelle tentative avec un nouveau nom.

La sauvegarde contient des données sensibles. La copier vers un stockage chiffré hors hôte et vérifier périodiquement sa restauration. Les sommes détectent les altérations accidentelles. Elles ne prouvent pas l’origine du dossier. Restaurer uniquement une sauvegarde de confiance.

## Restaurer dans une instance isolée

Préparer un nouveau fichier de production avec un `CMS_PROD_DATA_DIR` distinct et des dossiers vides. Préparer un projet Compose distinct et démarrer uniquement PostgreSQL et Redis. Vérifier le fichier avec le préflight avant le démarrage. Par exemple, pour un projet de reprise explicitement nommé

```bash
node scripts/compose-prod.mjs --env-file /chemin/reprise.env check
podman compose --env-file /chemin/reprise.env -p realstackcms-reprise \
  -f compose.yaml -f compose.prod.yaml up -d --build database redis
node scripts/restore-prod.mjs --env-file /chemin/reprise.env \
  --project realstackcms-reprise --confirm-project realstackcms-reprise \
  --backup /sauvegardes/instance-20261215
```

Utiliser `--engine docker` pour Docker. Le projet par défaut est `realstackcms-prod`. Le nom confirmé doit correspondre au projet choisi. Le script exige une base, un Redis et un dossier média vides, ainsi que l’arrêt des écrivains. Il vérifie le manifeste et le format du dump avant la copie. `pg_restore` s’exécute dans une transaction sans suppression préalable. Aucun service applicatif n’est démarré par la restauration.

Un échec peut laisser des médias partiellement copiés. Conserver la sauvegarde et examiner la cible. Recréer une cible vide après vérification humaine avant de réessayer. Ne jamais vider une instance active. Une interruption brutale peut aussi laisser `.backup-restore.lock` ou des écrivains arrêtés. Vérifier qu’aucune opération n’est active avant de retirer le verrou et de relancer les services concernés.

## Vérification et remise en service

Contrôler les migrations, les comptes, les documents et la lecture de plusieurs médias dans la cible. Démarrer l’application sur un environnement isolé et vérifier `/health/ready` avant toute bascule. Conserver l’ancienne instance et la sauvegarde jusqu’à validation. La bascule du trafic et le retour à l’ancienne instance restent des opérations explicites de l’exploitant.

Redis n’est pas sauvegardé. Une cible Redis non vide est refusée pour éviter de rejouer des tâches anciennes. Les tâches en attente après le point de sauvegarde peuvent devoir être réémises depuis les données persistantes. Examiner les effets avant toute réémission. La perte maximale de données dépend du dernier backup réussi. Mesurer la durée de reprise avec un exercice et fixer une fréquence adaptée aux objectifs de reprise.

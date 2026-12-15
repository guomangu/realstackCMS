# Publier un site à la racine d’un domaine

1. Dans `/studio`, ouvrez le site et publiez une page à l’adresse `/`.
2. Dans **Domaines**, ajoutez le nom d’hôte sans protocole, avec le rôle principal. Placez le TXT `_realstack-verify.<hôte>` fourni par Studio dans le DNS, puis cliquez sur **Vérifier le DNS**.
3. Faites pointer le domaine vers le serveur Caddy et configurez le DNS public pour la délivrance TLS. Le site et ses pages sont alors accessibles à `https://<hôte>/` et `https://<hôte>/<page>`.
4. Ouvrez `https://<hôte>/studio` pour administrer le site. Les appels API et les cookies de session utilisent ce même domaine. Les anciens liens `/s/<slug>` restent disponibles.

Seuls les domaines principaux ou alias vérifiés d’un site publié servent les pages publiques. Un alias configuré pour rediriger renvoie vers le domaine principal vérifié. Les chemins Studio, connexion, API et ressources sont réservés. Sans site associé, l’hôte d’administration conserve son accueil.

## Vérification locale

Après démarrage de la stack, utilisez un domaine de test contrôlé dont le DNS local fournit le TXT de vérification. La résolution dans `/etc/hosts` seule ne fournit pas de TXT à la vérification DNS. Pour vérifier le routage HTTP directement sur l’API après association et publication, envoyez le nom d’hôte dans l’en-tête `Host`, par exemple `curl -H 'Host: site.example.test' http://localhost:3000/`. Adaptez le port à votre configuration. Pour tester Studio et TLS via Caddy, configurez aussi la résolution et un certificat de confiance adaptés à votre environnement.

Les tests ciblés `node --import tsx backend/tests/cms-root-domain.test.ts` utilisent des stores mémoire et ne vérifient ni le DNS réel ni la délivrance TLS. Le guide de production décrit les prérequis du proxy et des certificats.

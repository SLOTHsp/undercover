# Undercover

Un jeu de soirée pour adultes. Tout le monde reçoit la même question « Qui de nous… », sauf l’undercover, qui en reçoit une presque identique, sans le savoir.

## Les règles

L’appli distribue les questions et tient les comptes. Tout le reste se passe à voix haute, autour de la table.

1. Chacun lit sa question en secret, et peut la relire quand il veut. Les joueurs n’ont rien d’autre à faire sur leur téléphone.
2. Tout le monde désigne quelqu’un en même temps (soi-même compris), puis se justifie. Débat ouvert, sans ordre de parole.
3. L’hôte lance un chrono, ou pas. Il passe au vote quand il veut, sinon l’appli le fait à la fin du temps.
4. On vote à voix haute. L’hôte touche le nom de la personne qui sort, ou « Personne ne sort ». Son rôle est annoncé à tout le monde.
5. S’il reste un infiltré, l’hôte choisit : nouvelle question ou même question. Les rôles ne changent pas.

Les joueurs gagnent quand tous les infiltrés sont trouvés. Les infiltrés gagnent quand il ne reste qu’un joueur normal. Les questions et les rôles sont révélés à la fin.

- **Undercover** : il a une question presque identique, et ne le sait pas. Un seul, ou deux à partir de 6 joueurs.
- **Mister White** (en option, à partir de 5 joueurs, ou 7 avec deux undercovers) : il n’a pas de question, et il le sait. S’il est démasqué, il peut deviner à voix haute la question des joueurs. La table juge, l’hôte valide, et il gagne seul s’il a trouvé.
- **Fin de partie** : jusqu’au bout, ou en 3 votes. Compter un vote de plus avec un second undercover, et un de plus avec Mister White.
- **Chrono** : de 15 secondes à 5 minutes. Une barre se vide sur tous les téléphones, et une clochette sonne chez l’hôte.
- **Chacun son téléphone** : l’hôte crée la partie et partage le lien ou le code. 3 à 12 joueurs.
- **Un seul téléphone** : on le fait passer pour lire les questions.
- **Sur mesure** : l’hôte écrit les deux questions, mène la partie et ne joue pas. Les questions du départ servent toute la partie.

## Installer sur un serveur, à côté d’un autre site

C’est le cas de `serveurgoatmatt.com`, qui héberge déjà la Pyramide. L’Undercover s’ajoute à côté, sur son propre port et son propre sous-domaine, sans toucher à l’autre site.

**1. Récupérer le code** (le dépôt est privé : il faut y avoir accès, comme pour la Pyramide)

```sh
git clone https://github.com/SLOTHsp/undercover.git
cd undercover
```

**2. Lancer l’appli**, au choix :

```sh
# Avec Docker : écoute sur 127.0.0.1:3001
docker compose up -d --build
```

```sh
# Sans Docker, comme la Pyramide (Node.js 20 ou plus récent)
npm install --omit=dev
PORT=3001 npm start     # à confier à l’outil qui garde déjà la Pyramide allumée (pm2, systemd…)
```

Port 3001 déjà pris, ou proxy qui tourne lui-même dans Docker : voir l’option `LISTEN` en haut de `compose.yaml`.

**3. Ajouter le sous-domaine** `undercover.serveurgoatmatt.com` : même réglage DNS et même configuration de proxy que `pyramide.serveurgoatmatt.com`, en changeant seulement le nom et le port (`3001`). Le HTTPS est nécessaire pour le partage du lien et l’écran qui reste allumé.

Les WebSockets sont conseillés mais pas obligatoires : si le proxy ne les laisse pas passer, le jeu fonctionne quand même.

**4. Vérifier** : `https://undercover.serveurgoatmatt.com/healthz` répond `{"ok":true,"rooms":0}`.

**Mettre à jour**, même en pleine partie (les joueurs reprennent leur place tout seuls) :

```sh
git pull
docker compose up -d --build     # ou : npm install --omit=dev, puis relancer l’appli
```

Les parties en cours sont enregistrées dans le volume `parties` avec Docker, sinon dans `data/rooms.json`. Lancez une seule instance.

Sur un serveur vide, sans proxy : `DOMAIN=jeu.exemple.fr docker compose --profile https up -d --build` ajoute Caddy, qui gère le HTTPS tout seul (ports 80 et 443 libres).

## Mettre en ligne sur Render

1. Sur [render.com](https://render.com), connectez-vous avec GitHub.
2. Cliquez sur **New > Blueprint** et choisissez ce dépôt (autorisez Render à y accéder si besoin).
3. Validez : Render lit `render.yaml` et lance l’appli.
4. Partagez l’adresse en `https://….onrender.com` affichée par Render.

Chaque modification envoyée sur `main` doit relancer un déploiement automatiquement.

À savoir avec l’offre gratuite : après 15 minutes sans activité, l’appli se met en veille, et le premier chargement suivant prend environ une minute. Ouvrez-la un peu avant de jouer.

## Pour une grande soirée

- **Serveur d’un ami** : le plus sûr, les parties survivent à un redémarrage.
- **Render gratuit** : l’appli s’endort après 15 minutes sans aucun trafic. Les téléphones connectés à une partie comptent comme du trafic. Ouvrez-la cinq minutes avant les invités. Render peut aussi la redémarrer à tout moment, et la partie en cours est alors perdue.
- **Render payant** : pas de veille. Pour que les parties survivent à un redémarrage, il faut en plus un disque persistant, par exemple monté sur `/data`, avec la variable `DATA_FILE=/data/rooms.json`.
- **Vérifier avant les invités.** Ouvrez `/healthz` : il doit répondre `{"ok":true,…}`. Faites une partie d’essai à trois avec des téléphones différents.
- **Pendant la soirée.** L’hôte peut libérer la place d’un joueur qui a changé de téléphone (bouton « Menu »). Si l’hôte s’absente plus de 90 secondes, un autre joueur prend sa place.

## Lancer sur son ordinateur

Il faut Node.js 20 ou plus récent.

```sh
npm install
npm start      # http://localhost:3000
npm test
```

## Appli Android (APK)

L’appli Android contient le jeu complet en mode **un seul téléphone** et fonctionne sans réseau (Android 8 ou plus récent).

```sh
apt install openjdk-21-jdk-headless aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 zip
./android/build.sh   # crée android/build/undercover.apk
```

L’appli embarque une copie de `public/` : reconstruisez-la après avoir modifié le jeu ou les questions. Gardez toujours la même clé de signature (`UC_KEYSTORE`, `UC_KEYSTORE_PASS`), sinon il faut désinstaller l’ancienne version avant d’installer la nouvelle. La clé n’est pas versionnée.

## Ajouter des questions

Tout est dans `public/shared/questions.js`. Chaque ligne est une famille, dont le jeu tire deux questions proches. Toutes commencent par « Qui de nous pourrait » ou « Qui de nous serait capable de ». Le jeu tire à parts égales les paires où un mot change et celles qui gardent le même sujet sous un autre angle.

```js
// Un mot change : P (« pourrait »), C (« serait capable de »)
P('adulte', 'attraper des morpions', 'attraper une mycose');

// Même sujet, autre angle : AP (« pourrait »), AC (« serait capable de »)
AP('adulte', 'refiler une mycose', 'avoir une mycose là, tout de suite');

// Deux détails croisés : les questions tirées ne diffèrent que par un seul
F('soft', 'Qui de nous pourrait sauter {a} {b} ?',
  ['habillé', 'nu'], ['dans une piscine', 'dans la Garonne']);
```

- Niveaux : `soft`, `trash`, `adulte` (+18).
- `{joueur}` est remplacé par le prénom d’un participant tiré au sort.
- Gardez des questions courtes, et pas de membres de la famille. `npm test` le vérifie (95 caractères maximum, 80 % de questions à 70 caractères ou moins).

## Bon à savoir

- Une partie survit à un redémarrage du serveur si son dossier de données est conservé (volume Docker, ou `DATA_FILE`).
- Au lancement, seuls les joueurs connectés participent : vérifiez que personne n’est marqué « absent » dans le salon.
- Un joueur qui a fermé la page rouvre le lien : il retrouve sa place tout seul.
- Un joueur qui a changé de téléphone : l’hôte ouvre « Menu », libère sa place, puis il rejoint avec le même prénom.
- L’hôte peut donner son rôle à quelqu’un d’autre depuis « Menu ».
- Si l’hôte reste absent 90 secondes, un autre joueur prend sa place.
- Le mode un seul téléphone fonctionne hors ligne après une première visite.

## Organisation du code

| Dossier | Contenu |
| --- | --- |
| `public/` | L’appli (HTML, CSS, JavaScript, sans étape de compilation) |
| `public/shared/` | Les règles et les questions, utilisées aussi par le serveur |
| `server/` | Le serveur des parties à plusieurs téléphones (Express et Socket.IO) |
| `test/` | Les tests |

Le mode un seul téléphone ne dépend pas du serveur : c’est lui qu’embarque l’APK, construit depuis `android/`.

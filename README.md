# Undercover

Un jeu de soirée pour adultes. Tout le monde reçoit la même question « Qui de nous… », sauf l’undercover, qui en reçoit une presque identique, sans le savoir.

## Les règles

1. Chacun lit sa question en secret.
2. Tout le monde pointe du doigt une personne (soi-même compris), en même temps.
3. Débat ouvert, sans ordre de parole : chacun explique son propre choix.
4. On vote contre une personne, qui sort du jeu. En cas d’égalité, on revote entre les ex æquo ; une nouvelle égalité n’élimine personne.
5. Si l’undercover est toujours là, l’hôte choisit : même question ou nouvelle question. L’undercover ne change pas. Sur mesure, on garde les questions du départ.

Les joueurs gagnent quand tous les undercovers sont trouvés. L’undercover gagne s’il ne reste que deux joueurs. Les questions ne sont révélées qu’à la fin.

- 3 à 12 joueurs, deux undercovers possibles à partir de 6.
- **Chrono des justifications** réglable dans le menu, de 15 secondes à 5 minutes, ou désactivé (2 minutes au départ). Une barre se vide, sans temps affiché. À la fin du temps, l’appli passe au vote.
- **Un seul téléphone** : on le fait passer, on pointe et on vote en vrai.
- **Chacun son téléphone** : l’hôte crée la partie et partage le lien ou le code.
- **Sur mesure** : un maître du jeu, qui ne joue pas, écrit les deux questions.

## Mettre en ligne sur Render

1. Sur [render.com](https://render.com), connectez-vous avec GitHub.
2. Cliquez sur **New > Blueprint** et choisissez ce dépôt (autorisez Render à y accéder si besoin).
3. Validez : Render lit `render.yaml` et lance l’appli.
4. Partagez l’adresse en `https://….onrender.com` affichée par Render.

Chaque modification envoyée sur `main` doit relancer un déploiement automatiquement.

À savoir avec l’offre gratuite : après 15 minutes sans activité, l’appli se met en veille, et le premier chargement suivant prend environ une minute. Ouvrez-la un peu avant de jouer.

## Installer sur un autre serveur

Avec Docker :

```sh
git clone https://github.com/SLOTHsp/undercover.git
cd undercover
```

`compose.yaml` lance l’appli et Caddy, qui obtient tout seul le certificat HTTPS et laisse passer les WebSockets :

```sh
DOMAIN=jeu.exemple.fr docker compose up -d --build
```

Le nom de domaine doit pointer vers le serveur, avec les ports 80 et 443 ouverts. Le HTTPS est nécessaire pour le partage du lien, l’écran qui reste allumé et le mode hors ligne.

Les parties en cours sont sauvegardées dans le volume `parties` : on peut redémarrer ou mettre à jour le serveur au milieu d’une partie, les joueurs reprennent leur place tout seuls. Lancez une seule instance.

## Pour une grande soirée

- **Serveur d’un ami (ci-dessus)** : le plus sûr, les parties sont sauvegardées dans un volume.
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

- Les parties à plusieurs téléphones disparaissent si le serveur redémarre.
- Au lancement, seuls les joueurs connectés participent : vérifiez que personne n’est marqué « absent » dans le salon.
- Un joueur qui a changé de téléphone : l’hôte ouvre « Menu », libère sa place, puis il rejoint avec le même prénom.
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

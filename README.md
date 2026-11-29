# Undercover

Un jeu de soirée pour adultes. Tout le monde reçoit la même question « Qui de nous… », sauf l’undercover, qui en reçoit une presque identique, sans le savoir.

## Les règles

1. Chacun lit sa question en secret.
2. Tout le monde pointe du doigt une personne (soi-même compris), en même temps.
3. Chacun se justifie.
4. On vote contre une personne, qui sort du jeu. En cas d’égalité, on revote entre les ex æquo ; une nouvelle égalité n’élimine personne.
5. Si l’undercover est toujours là, l’hôte choisit : même question ou nouvelle question. L’undercover ne change pas.

Les joueurs gagnent quand tous les undercovers sont trouvés. L’undercover gagne s’il ne reste que deux joueurs. Les questions ne sont révélées qu’à la fin.

- 3 à 12 joueurs, deux undercovers possibles à partir de 6.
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
docker compose up -d --build
```

L’appli écoute sur le port 3000. Pour l’ouvrir sur internet, placez-la derrière un proxy HTTPS (Caddy, Nginx, Traefik) qui laisse passer les WebSockets. Avec Caddy :

```
jeu.exemple.fr {
    reverse_proxy localhost:3000
}
```

Le HTTPS est nécessaire pour le partage du lien et le mode hors ligne. Lancez une seule instance : les parties sont gardées en mémoire.

## Lancer sur son ordinateur

Il faut Node.js 20 ou plus récent.

```sh
npm install
npm start      # http://localhost:3000
npm test
```

## Ajouter des questions

Tout est dans `public/shared/questions.js`. Une famille croise deux éléments et donne quatre questions ; le jeu en tire deux qui ne diffèrent que par un seul.

```js
F('trash', 'Qui de nous pourrait vomir {a} {b} ?',
  ['sur le canapé', 'dans le lit'], ['de {joueur}', 'de ses beaux-parents']);
```

- Niveaux : `soft`, `trash`, `adulte` (+18).
- `{joueur}` est remplacé par le prénom d’un participant tiré au sort.
- Vérifiez que les quatre combinaisons se lisent bien. `npm test` contrôle le format ; si vous ajoutez des familles, mettez à jour les totaux (100 et 400) dans `test/game.test.js`.

## Bon à savoir

- Les parties à plusieurs téléphones disparaissent si le serveur redémarre.
- Au lancement, seuls les joueurs connectés participent : vérifiez que personne n’est marqué « absent » dans le salon.
- Un joueur qui a changé de téléphone : l’hôte ouvre « Gérer la partie », libère sa place, puis il rejoint avec le même prénom.
- Si l’hôte reste absent 90 secondes, un autre joueur prend sa place.
- Le mode un seul téléphone fonctionne hors ligne après une première visite.

## Organisation du code

| Dossier | Contenu |
| --- | --- |
| `public/` | L’appli (HTML, CSS, JavaScript, sans étape de compilation) |
| `public/shared/` | Les règles et les questions, utilisées aussi par le serveur |
| `server/` | Le serveur des parties à plusieurs téléphones (Express et Socket.IO) |
| `test/` | Les tests |

Le mode un seul téléphone ne dépend pas du serveur, ce qui prépare la future version APK.

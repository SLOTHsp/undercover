// Catalogue des questions.
//
// Chaque entrée est une « famille » dont le jeu tire deux questions proches.
// Toutes commencent par « Qui de nous pourrait » ou « Qui de nous serait capable de ».
//
// Deux sortes de paires, tirées à parts égales :
//   un mot change          « attraper des morpions » / « attraper une mycose »
//     P(niveau, fin1, fin2)    → « Qui de nous pourrait … ? »
//     C(niveau, fin1, fin2)    → « Qui de nous serait capable de … ? »
//     F(niveau, phrase, [a1, a2], [b1, b2])  → deux détails croisés : les deux
//         questions tirées ne diffèrent que par UN détail.
//   même sujet, autre angle    « refiler une mycose » / « avoir une mycose là, tout de suite »
//     AP(niveau, fin1, fin2)   → « Qui de nous pourrait … ? »
//     AC(niveau, fin1, fin2)   → « Qui de nous serait capable de … ? »
// Une famille peut avoir plus de deux fins.
//
// niveau : 'soft', 'trash' ou 'adulte' (+18).
// {joueur} est remplacé par le prénom d’un participant tiré au sort
// (« de {joueur} » devient « d’Alice » tout seul).
//
// Règles : des questions courtes en majorité, et aucun membre de la famille.
// Ajoutez les vôtres à la fin de la liste.

const FAMILY_LIST = [];
const add = (k, l, s, a, b) => FAMILY_LIST.push({ k, l, s, a, b });
// « de » s’élide devant une voyelle (les verbes en H muet sont à éviter).
const de = (end) => (/^[aàâeéèêiîoôuû]/i.test(end) ? `d’${end}` : `de ${end}`);
const could = (kind) => (l, ...a) => add(kind, l, 'Qui de nous pourrait {a} ?', a);
const able = (kind) => (l, ...a) => add(kind, l, 'Qui de nous serait capable {a} ?', a.map(de));

const P = could('mot');
const C = able('mot');
const F = (l, s, a, b) => add('mot', l, s, a, b);
const AP = could('angle');
const AC = able('angle');

/* ──────────────────── Soft : un mot change ──────────────────── */

P('soft', 'pleurer devant un dessin animé', 'pleurer devant une pub');
P('soft', 'parler à son chien comme à un humain', 'parler à ses plantes comme à des humains');
P('soft', 'oublier son propre anniversaire', 'oublier l’anniversaire de {joueur}');
P('soft', 's’endormir au cinéma', 's’endormir en boîte');
P('soft', 'adopter une chèvre', 'adopter un serpent');
P('soft', 'claquer son salaire en fringues', 'claquer son salaire en bouffe');
P('soft', 'rater son avion', 'rater son train');
P('soft', 'perdre ses clés', 'perdre son téléphone');
P('soft', 'mettre le feu à la cuisine', 'inonder la salle de bain');
P('soft', 'foncer dans une porte vitrée', 'foncer dans un poteau');
P('soft', 'rester coincé dans un ascenseur', 'rester coincé dans des toilettes');
P('soft', 'tout plaquer pour élever des moutons', 'tout plaquer pour ouvrir un bar');
P('soft', 'mentir sur son CV', 'mentir sur son salaire');
P('soft', 'croire aux fantômes', 'croire aux extraterrestres');
P('soft', 'se faire tatouer sur un coup de tête', 'se raser le crâne sur un coup de tête');
P('soft', 'manger un truc tombé par terre', 'manger un yaourt périmé');
P('soft', 'se battre pour la dernière part de pizza', 'se battre pour la dernière frite');
P('soft', 'chanter à tue-tête dans le métro', 'danser comme un fou dans le métro');
P('soft', 'devenir influenceur voyage', 'devenir influenceur fitness');
P('soft', 'porter le même jean toute la semaine', 'porter le même pull toute la semaine');
P('soft', 'draguer pour éviter une amende', 'draguer pour entrer en boîte');
P('soft', 'se perdre place du Capitole', 'se perdre dans le métro de Toulouse');
P('soft', 'pleurer pour un match de rugby', 'pleurer pour un match de foot');
P('soft', 'manger un cassoulet au petit-déjeuner', 'manger un kebab au petit-déjeuner');
P('soft', 'avoir peur d’un pigeon', 'avoir peur d’une araignée');
P('soft', 'faire tomber son téléphone dans les toilettes', 'faire tomber son téléphone dans la Garonne');
P('soft', 'faire semblant de connaître un film', 'faire semblant de connaître un groupe');
P('soft', 'se faire mordre par un canard', 'se faire mordre par un chihuahua');
P('soft', 'pleurer en perdant à Mario Kart', 'pleurer en perdant au Uno');
P('soft', 'rater des pâtes', 'rater une salade');
P('soft', 'pleurer devant son banquier', 'pleurer devant un contrôleur');
P('soft', 'tomber en trottinette', 'tomber à vélo');
P('soft', 'devenir célèbre pour une bêtise', 'devenir célèbre pour son talent');
P('soft', 'gagner un concours de rots', 'gagner un concours de grimaces');
P('soft', 'se tromper de voiture en montant', 'se tromper d’appartement en rentrant');
P('soft', 'participer à une télé-réalité', 'participer à un jeu télé');
P('soft', 'finir président', 'finir maire de Toulouse');
P('soft', 'se faire arnaquer par un faux livreur', 'se faire arnaquer par un faux banquier');
P('soft', 'arriver en retard à un mariage', 'arriver en retard à un enterrement');
P('soft', 'collectionner les peluches', 'collectionner les tickets de caisse');
C('soft', 'manger une pizza entière tout seul', 'manger un pot de glace entier tout seul');
C('soft', 'dormir quinze heures d’affilée', 'jouer quinze heures d’affilée');
C('soft', 'attendre trois heures pour un concert', 'attendre trois heures pour un burger');
C('soft', 'traverser Toulouse en pyjama', 'traverser Toulouse en tongs');
C('soft', 'se disputer avec un serveur', 'se disputer avec une borne de commande');
C('soft', 'survivre une semaine sans téléphone', 'survivre une semaine sans douche chaude');
C('soft', 'insulter son GPS', 'insulter son ordinateur');
C('soft', 'imiter l’accent toulousain', 'imiter l’accent marseillais');

F('soft', 'Qui de nous pourrait sauter {a} {b} ?',
  ['habillé', 'nu'], ['dans une piscine', 'dans la Garonne']);
F('soft', 'Qui de nous pourrait finir {a} avec {b} ?',
  ['au poste', 'aux urgences'], ['{joueur}', 'un inconnu']);
F('soft', 'Qui de nous pourrait pleurer {a} à {b} ?',
  ['de joie', 'de rage'], ['un concert', 'un match']);
F('soft', 'Qui de nous pourrait s’endormir {a} {b} ?',
  ['sur la plage', 'dans le bus'], ['la bouche ouverte', 'en ronflant']);
F('soft', 'Qui de nous serait capable de partir {a} avec {b} ?',
  ['au bout du monde', 'au camping'], ['{joueur}', 'un inconnu']);

/* ──────────────────── Soft : même sujet, autre angle ──────────────────── */

AP('soft', 'oublier son passeport', 'perdre son passeport à l’étranger');
AP('soft', 'faire semblant d’aimer un cadeau', 'revendre un cadeau en cachette');
AP('soft', 'offrir un cadeau déjà reçu', 'oublier d’acheter un cadeau');
AP('soft', 'envoyer un vocal de dix minutes', 'ne jamais écouter les vocaux');
AP('soft', 'se tromper de groupe en envoyant un message', 'créer un groupe juste pour critiquer');
AP('soft', 'croire à un complot', 'inventer un complot');
AP('soft', 'rejoindre une secte', 'créer sa propre secte');
AC('soft', 'liker ses propres photos', 'supprimer une photo faute de likes');
AP('soft', 'se faire livrer un seul croissant', 'devenir ami avec son livreur');
AP('soft', 'pleurer au karaoké', 's’entraîner en secret pour le karaoké');
AP('soft', 's’incruster à une soirée', 'quitter une soirée sans dire au revoir');
AP('soft', 'annuler une soirée au dernier moment', 'oublier d’inviter {joueur} à une soirée');
AC('soft', 'tricher au Monopoly', 'quitter la table en plein Monopoly');
AC('soft', 'inventer les règles d’un jeu', 'lire les règles d’un jeu pendant une heure');
AP('soft', 'fouiller dans le frigo des autres', 'cacher sa nourriture dans le frigo');
AC('soft', 'piquer dans l’assiette des autres', 'refuser de partager son assiette');
AP('soft', 'se mettre au sport pendant trois jours', 'payer la salle de sport sans y aller');
AC('soft', 'courir un marathon sans entraînement', 'mentir sur son temps au marathon');
AP('soft', 'rater son permis cinq fois', 'perdre tous ses points de permis');
AP('soft', 'faire un créneau en vingt minutes', 'abandonner un créneau et rentrer chez soi');
AP('soft', 'faire semblant d’être au téléphone', 'ne jamais décrocher son téléphone');
AC('soft', 'changer de trottoir pour éviter quelqu’un', 'faire attendre quelqu’un pour l’éviter');
AC('soft', 'dire « chocolatine » exprès à Paris', 'finir par dire « pain au chocolat » à Paris');
AP('soft', 'se moquer de l’accent toulousain', 'cacher son accent toulousain');
AP('soft', 'râler chaque jour contre le métro', 'rater le dernier métro');
AC('soft', 'se vanter de son cassoulet', 'faire passer un cassoulet en boîte pour maison');
AP('soft', 'gagner au loto et ne rien dire', 'perdre son ticket de loto gagnant');
AP('soft', 'mettre cinq réveils', 'ne pas entendre cinq réveils');
AC('soft', 'raconter la fin d’un film', 'raconter un film pendant une heure');
AP('soft', 'pleurer devant un film de Noël', 'connaître un film de Noël par cœur');
AP('soft', 'faire un discours à son anniversaire', 'pleurer à son propre anniversaire');
AP('soft', 'rire à un enterrement', 'organiser son propre enterrement');
AP('soft', 'survivre à une apocalypse zombie', 'devenir chef pendant une apocalypse zombie');
AP('soft', 'mourir en premier dans un film d’horreur', 'hurler pendant tout un film d’horreur');
AC('soft', 'faire tomber un gâteau d’anniversaire', 'manger un gâteau avant les bougies');
AP('soft', 'suivre son GPS jusque dans un champ', 'se perdre en refusant de mettre le GPS');
AP('soft', 'applaudir quand l’avion atterrit', 'paniquer au moindre trou d’air en avion');
AP('soft', 's’endormir au travail', 'faire semblant de travailler toute la journée');
AP('soft', 'démissionner sur un coup de tête', 'menacer de démissionner chaque semaine');
AC('soft', 'oublier un prénom au bout de dix secondes', 'inventer un surnom pour cacher un oubli');
AC('soft', 'commander un truc inutile à 3 h du matin', 'oublier ce qu’il a commandé à 3 h du matin');
AP('soft', 'tomber en pleine rue', 'faire semblant de courir après une chute');
AP('soft', 'saluer quelqu’un qu’il ne connaît pas', 'ignorer un ami sans le faire exprès');
AC('soft', 'balancer un secret en deux minutes', 'inventer un secret pour faire l’intéressant');
AC('soft', 'mentir sur son âge pour une réduction', 'mentir sur son âge par coquetterie');
AP('soft', 'passer une journée sans parler', 'passer une journée à parler tout seul');
AP('soft', 'se faire virer d’un buffet à volonté', 'remplir son sac au buffet à volonté');
AP('soft', 's’endormir là, tout de suite', 'faire semblant de dormir pour éviter une corvée');
AP('soft', 'avoir une chaussette trouée là, tout de suite', 'recoudre une chaussette trouée');
AC('soft', 'vider le frigo de {joueur}', 'remplir le frigo de {joueur} de trucs bizarres');
AP('soft', 'parler tout seul dans la rue', 'répondre à quelqu’un qui parlait à un autre');
AC('soft', 'raconter une blague nulle', 'rire seul à sa propre blague');
AP('soft', 'faire un selfie avec une star', 'demander un selfie à la mauvaise personne');
AP('soft', 'adopter dix chats', 'faire parler son chat avec une petite voix');
AC('soft', 'adopter un pigeon blessé', 'négocier avec un pigeon agressif');

/* ──────────────────── Trash : un mot change ──────────────────── */

P('trash', 'vomir dans un Uber', 'vomir dans le métro');
P('trash', 'vomir sur {joueur}', 'vomir dans le lit de {joueur}');
P('trash', 'faire pipi au lit après une cuite', 'faire pipi dans une plante après une cuite');
P('trash', 'faire caca derrière un buisson', 'faire caca dans la mer');
P('trash', 'puer des pieds', 'puer de la gueule');
P('trash', 'renifler ses chaussettes', 'renifler ses aisselles');
P('trash', 'péter pendant un date', 'péter pendant un entretien d’embauche');
P('trash', 'manger dans une poubelle', 'manger dans la gamelle d’un chien');
P('trash', 'goûter de la pâtée pour chat', 'goûter des croquettes pour chien');
P('trash', 'boire l’eau d’un vase', 'boire l’eau d’un aquarium');
P('trash', 'finir ivre mort à Saint-Pierre', 'finir ivre mort aux Carmes');
P('trash', 'dormir ivre sur un banc', 'dormir ivre dans une cage d’escalier');
P('trash', 'insulter un policier', 'insulter un videur');
P('trash', 'se faire virer d’une boîte', 'se faire virer d’un mariage');
P('trash', 'se battre avec un inconnu', 'se battre avec un cygne');
P('trash', 'mordre quelqu’un en soirée', 'gifler quelqu’un en soirée');
P('trash', 'finir en slip en soirée', 'finir en slip place du Capitole');
P('trash', 'créer un faux compte pour espionner son ex', 'créer un faux compte pour espionner son boss');
P('trash', 'draguer la moitié d’un ami', 'draguer le patron d’un ami');
P('trash', 'trahir {joueur} pour 10 000 euros', 'trahir {joueur} pour un plan cul');
P('trash', 'voler dans un magasin', 'voler un panneau dans la rue');
P('trash', 'inventer une maladie pour sécher le boulot', 'inventer un décès pour sécher le boulot');
P('trash', 'cracher dans le café de son patron', 'cracher dans le verre de son ex');
P('trash', 's’incruster à un enterrement pour le buffet', 's’incruster à un mariage pour le buffet');
P('trash', 'finir en prison en vacances', 'finir à l’hôpital en vacances');
P('trash', 'se faire tatouer le prénom de son ex', 'se faire tatouer le prénom d’un plan cul');
P('trash', 'vendre un rein pour un iPhone', 'vendre un ami pour un iPhone');
P('trash', 'utiliser la brosse à dents d’un autre', 'utiliser le rasoir d’un autre');
P('trash', 'pisser dans une bouteille par flemme', 'pisser dans l’évier par flemme');
P('trash', 'manger un kebab ramassé par terre', 'mâcher un chewing-gum ramassé par terre');
P('trash', 'finir le verre d’un inconnu', 'finir l’assiette d’un inconnu');
P('trash', 'se réveiller dans une autre ville', 'se réveiller dans le jardin d’un inconnu');
P('trash', 'draguer un policier', 'draguer son dentiste');
P('trash', 'ruiner une amitié pour un crush', 'ruiner une amitié pour de l’argent');
P('trash', 'se moucher dans les draps d’un autre', 'se moucher dans les rideaux d’un autre');
P('trash', 'porter le même slip trois jours', 'porter les mêmes chaussettes trois jours');
P('trash', 'avoir la diarrhée à un premier date', 'avoir la diarrhée en pleine randonnée');
P('trash', 'finir seul avec douze chats', 'finir seul avec une poupée gonflable');
P('trash', 'manger {joueur} sur une île déserte', 'manger {joueur} juste par curiosité');
C('trash', 'lécher des toilettes pour 1 000 euros', 'lécher une barre de métro pour 1 000 euros');
C('trash', 'boire du vinaigre pour un pari', 'boire de l’huile de friture pour un pari');
C('trash', 'frapper un distributeur', 'frapper une trottinette');
C('trash', 'dormir dans sa voiture après une cuite', 'dormir dans une baignoire après une cuite');
C('trash', 'faire un doigt d’honneur à un radar', 'faire un doigt d’honneur à un chauffeur de bus');
C('trash', 'montrer ses fesses depuis une voiture', 'montrer ses fesses à un mariage');
C('trash', 'quitter un date pour un kebab', 'quitter un date pour rejoindre son ex');
C('trash', 'uriner place du Capitole', 'uriner dans le métro toulousain');

F('trash', 'Qui de nous pourrait envoyer un {a} à son {b} ?',
  ['pavé bourré', 'vocal en pleurant'], ['ex', 'boss']);
F('trash', 'Qui de nous pourrait se réveiller {a} avec {b} ?',
  ['aux Carmes', 'à Jean-Jaurès'], ['une seule chaussure', 'un tatouage inconnu']);
F('trash', 'Qui de nous pourrait draguer {a} de {b} ?',
  ['l’ex', 'le crush'], ['{joueur}', 'son meilleur ami']);
F('trash', 'Qui de nous pourrait faire pipi {a} de {b} ?',
  ['dans la piscine', 'dans la douche'], ['{joueur}', 'son boss']);

/* ──────────────────── Trash : même sujet, autre angle ──────────────────── */

AP('trash', 'boucher les toilettes chez {joueur}', 's’enfuir après avoir bouché des toilettes');
AC('trash', 'sortir des toilettes sans se laver les mains', 'faire semblant de se laver les mains');
AP('trash', 'passer une semaine sans se doucher', 'mentir en disant s’être douché');
AP('trash', 'faire caca la porte ouverte', 'prendre son caca en photo');
AP('trash', 'péter sur quelqu’un', 'accuser quelqu’un d’autre d’avoir pété');
AC('trash', 'lâcher un pet là, tout de suite', 'se retenir de péter depuis une heure');
AP('trash', 'roter au visage de quelqu’un', 'roter l’alphabet en soirée');
AC('trash', 'manger ses crottes de nez', 'coller une crotte de nez sous une table');
AP('trash', 'vomir et reprendre un verre', 'cacher son vomi au lieu de nettoyer');
AP('trash', 'déclencher une bagarre', 'disparaître au début d’une bagarre');
AP('trash', 'tromper sa moitié', 'couvrir la tromperie d’un ami', 'pardonner une tromperie');
AP('trash', 'fouiller le téléphone de sa moitié', 'tout effacer avant de prêter son téléphone');
AC('trash', 'brûler les affaires de son ex', 'garder en secret un t-shirt de son ex');
AP('trash', 'ghoster après un an de relation', 'revenir comme une fleur après avoir ghosté');
AC('trash', 'rompre par SMS', 'envoyer un ami rompre à sa place');
AP('trash', 'liker par erreur une vieille photo de son ex', 'espionner son ex avec le compte d’un ami');
AC('trash', 'balancer un secret de {joueur}', 'inventer une rumeur sur {joueur}');
AP('trash', 'critiquer un ami dès qu’il part', 'envoyer une critique à la personne critiquée');
AP('trash', 'ne jamais rembourser un ami', 'réclamer 2 euros à un ami');
AC('trash', 'partir sans payer l’addition', 'recompter l’addition au centime près');
AP('trash', 'disparaître au moment de sa tournée', 'offrir une tournée avec l’argent des autres');
AP('trash', 'arriver au boulot encore ivre', 'boire en cachette au boulot');
AP('trash', 'se faire virer dès le premier jour', 'tout faire pour se faire virer');
AC('trash', 'gâcher un mariage avec un discours ivre', 'pécho quelqu’un pendant les discours');
AP('trash', 'parler de son ex pendant tout un date', 'pleurer en parlant de son ex à un date');
AP('trash', 'envoyer vingt messages ivre à son crush', 'bloquer son crush par honte le lendemain');
AP('trash', 'appeler son ex en pleurant', 'oublier avoir appelé son ex la veille');
AP('trash', 'se mettre torse nu après deux verres', 'perdre son t-shirt en soirée');
AP('trash', 'monter sur le bar pour danser', 'tomber du bar en dansant');
AC('trash', 'se faire porter dehors par un videur', 'négocier une heure avec un videur');
AC('trash', 'abandonner un ami ivre', 'filmer un ami ivre au lieu de l’aider');
AP('trash', 'éclater de rire quand quelqu’un tombe', 'filmer quelqu’un qui tombe');
AP('trash', 'dénoncer un ami pour éviter une amende', 'faire sauter une amende en pleurant');
AP('trash', 'mentir un an sur son métier', 'se faire griller en mentant sur son métier');
AP('trash', 'sortir avec deux personnes en même temps', 'confondre les prénoms de deux conquêtes');
AP('trash', 'raconter sa rupture en story', 'annoncer une rupture avant de la faire');
AC('trash', 'refiler sa gastro à tout le monde', 'venir en soirée avec une gastro');
AP('trash', 'embrasser sans s’être brossé les dents', 'oublier de se brosser les dents trois jours');
AP('trash', 'se couper les ongles à table', 'garder ses rognures d’ongles');
AC('trash', 'percer le bouton de quelqu’un d’autre', 'montrer son pus à tout le monde');
AP('trash', 'porter un slip sale là, tout de suite', 'sortir sans slip faute de lessive');
AP('trash', 'pleurer ivre dans les toilettes', 's’endormir ivre dans les toilettes');
AP('trash', 'perdre une chaussure en soirée', 'rentrer avec la chaussure d’un autre');
AP('trash', 'oublier toute sa soirée', 'raconter une soirée dont il n’a aucun souvenir');
AP('trash', 'finir en garde à vue', 'sympathiser avec les flics en garde à vue');
AC('trash', 'fuir devant la police', 'se vanter d’avoir semé la police');
AC('trash', 'lire les messages d’un autre en cachette', 'répondre avec le téléphone d’un autre');
AP('trash', 'mettre la honte à {joueur} en public', 'faire semblant de ne pas connaître {joueur}');
AC('trash', 'draguer juste pour un verre gratuit', 'accepter un verre puis disparaître');
AP('trash', 'voler des verres dans un bar', 'casser des verres dans un bar');
AP('trash', 'avoir la gueule de bois trois jours', 'jurer d’arrêter de boire chaque lendemain');
AC('trash', 'manger un truc périmé depuis un mois', 'servir un truc périmé à ses amis');
AP('trash', 'puer des pieds là, tout de suite', 'enlever ses chaussures chez les autres');
AP('trash', 'faire pipi dans une piscine', 'sortir d’une piscine pour dénoncer un pipi');

/* ──────────────────── +18 : un mot change ──────────────────── */

P('adulte', 'coucher avec son ex', 'coucher avec l’ex de {joueur}');
P('adulte', 'coucher pour une promotion', 'coucher pour ne plus payer de loyer');
P('adulte', 'coucher pour 100 000 euros', 'coucher pour une voiture de luxe');
P('adulte', 'coucher avec un inconnu en vacances', 'coucher avec son voisin');
P('adulte', 'coucher avec un collègue', 'coucher avec son boss');
P('adulte', 'coucher dans les toilettes d’un bar', 'coucher dans une cabine d’essayage');
P('adulte', 'coucher dans un ascenseur', 'coucher dans un avion');
P('adulte', 'faire l’amour dans une voiture', 'faire l’amour dans une tente');
P('adulte', 'faire l’amour sur la plage', 'faire l’amour au bord du canal du Midi');
P('adulte', 'faire l’amour chez {joueur} en soirée', 'faire l’amour dans le lit de {joueur}');
P('adulte', 'dire le mauvais prénom au lit', 'dire son propre prénom au lit');
P('adulte', 'garder ses chaussettes au lit', 'garder sa casquette au lit');
P('adulte', 'proposer un plan à trois', 'proposer un plan à quatre');
P('adulte', 'attraper des morpions', 'attraper une mycose');
P('adulte', 'devenir acteur porno', 'devenir strip-teaseur');
P('adulte', 'faire un strip-tease en soirée', 'faire un lap dance en soirée');
P('adulte', 'avoir un fétichisme des pieds', 'avoir un fétichisme des aisselles');
P('adulte', 'sucer des orteils', 'lécher une aisselle');
P('adulte', 'sortir les menottes le premier soir', 'sortir un déguisement le premier soir');
P('adulte', 'réclamer une fessée', 'réclamer qu’on lui tire les cheveux');
P('adulte', 'faire l’amour sur le bureau du patron', 'faire l’amour dans la salle de pause');
P('adulte', 'faire l’amour dans une salle de cinéma', 'faire l’amour dans une piscine publique');
P('adulte', 'installer un miroir au plafond', 'installer une barre de pole dance chez soi');
P('adulte', 'se déguiser en infirmier au lit', 'se déguiser en pompier au lit');
P('adulte', 'sortir la chantilly au lit', 'sortir la pâte à tartiner au lit');
P('adulte', 'vendre des photos de ses pieds', 'vendre ses sous-vêtements portés');
P('adulte', 'poser nu pour un cours de dessin', 'poser nu pour un calendrier');
P('adulte', 'aller dans un club libertin', 'aller sur une plage naturiste');
P('adulte', 'coucher avec deux amis à leur insu', 'coucher avec le crush d’un ami');
P('adulte', 'fantasmer sur son boss', 'fantasmer sur son médecin');
P('adulte', 'embrasser {joueur} après deux verres', 'finir au lit avec {joueur}');
P('adulte', 'éclater de rire en plein acte', 'éternuer en plein acte');
P('adulte', 'péter en plein acte', 'roter en plein acte');
P('adulte', 'penser à une célébrité en plein acte', 'penser à son ex en plein acte');
P('adulte', 'faire l’amour sous la douche', 'faire l’amour dans un jacuzzi');
P('adulte', 'coucher avec son coach sportif', 'coucher avec son kiné');
P('adulte', 'mordre au lit', 'griffer au lit');
P('adulte', 'envoyer un nude à son ex', 'envoyer un nude à un inconnu');
P('adulte', 'faire l’amour devant un match de rugby', 'faire l’amour devant un film d’horreur');
P('adulte', 'avoir un plan cul à Rangueil', 'avoir un plan cul à Saint-Cyprien');
C('adulte', 'faire l’amour dans un train de nuit', 'faire l’amour dans un camping-car');
C('adulte', 'faire l’amour sur la machine à laver', 'faire l’amour sur la table de la cuisine');
C('adulte', 'coucher sur le canapé d’un ami', 'coucher dans la baignoire d’un ami');
C('adulte', 'mettre du rap pour faire l’amour', 'mettre du Céline Dion pour faire l’amour');
C('adulte', 'coucher avec deux personnes le même jour', 'coucher avec deux amis du même groupe');
C('adulte', 'ouvrir au livreur en peignoir', 'ouvrir au livreur en sous-vêtements');
C('adulte', 'tenter le speed dating libertin', 'tenter le camping naturiste');

F('adulte', 'Qui de nous pourrait coucher avec {a} {b} ?',
  ['son ex', 'un inconnu'], ['par ennui', 'pour se venger']);
F('adulte', 'Qui de nous pourrait faire l’amour dans {a} en {b} ?',
  ['un parking', 'une cabine d’essayage'], ['plein jour', 'pleine soirée']);
F('adulte', 'Qui de nous pourrait s’endormir {a} avec {b} ?',
  ['avant l’acte', 'pendant l’acte'], ['son crush', 'un coup d’un soir']);
F('adulte', 'Qui de nous pourrait avoir un plan cul avec {a} de {b} ?',
  ['le boss', 'l’ex'], ['{joueur}', 'son meilleur ami']);
F('adulte', 'Qui de nous serait capable d’envoyer un {a} à {b} ?',
  ['nude', 'message coquin'], ['son boss', '{joueur}']);

/* ──────────────────── +18 : même sujet, autre angle ──────────────────── */

AP('adulte', 'refiler une mycose', 'avoir une mycose là, tout de suite', 'cacher une mycose à son plan cul');
AP('adulte', 'avoir un sextoy sur soi là, tout de suite', 'donner un prénom à son sextoy');
AP('adulte', 'envoyer un nude par erreur', 'avoir un nude prêt à partir là, tout de suite');
AP('adulte', 'coucher le premier soir', 'jurer ne jamais coucher le premier soir');
AP('adulte', 'se faire griller en pleine action', 'continuer après s’être fait griller en action');
AP('adulte', 's’endormir pendant les préliminaires', 'bâcler les préliminaires');
AP('adulte', 'simuler un orgasme', 'ne pas voir qu’on lui simule un orgasme');
AP('adulte', 'simuler un mal de tête pour éviter le sexe', 'réclamer du sexe contre un mal de tête');
AC('adulte', 'décrocher un appel en plein acte', 'appeler un ami juste après l’acte');
AP('adulte', 'tourner une sextape', 'perdre sa sextape');
AP('adulte', 'ouvrir un OnlyFans', 's’abonner à un OnlyFans');
AP('adulte', 'sortir sans sous-vêtements', 'perdre ses sous-vêtements en soirée');
AP('adulte', 'avoir trois plans cul en même temps', 'confondre les prénoms de ses plans cul');
AP('adulte', 'tomber amoureux de son plan cul', 'garder le même plan cul pendant dix ans');
AP('adulte', 'rappeler un très mauvais coup', 'se vanter d’être un très bon coup');
AC('adulte', 'fuir au réveil après un coup d’un soir', 's’installer chez son coup d’un soir');
AP('adulte', 'tenir un an sans sexe', 'se plaindre après trois jours sans sexe');
AP('adulte', 'regarder du porno au travail', 'laisser un onglet porno ouvert au boulot');
AP('adulte', 'liker du porno avec son compte public', 'avoir un compte secret pour suivre du porno');
AC('adulte', 'casser un lit en faisant l’amour', 'raconter fièrement comment son lit a cassé');
AP('adulte', 'rester coincé avec des menottes', 'avoir des menottes sous son lit');
AC('adulte', 'réveiller les voisins en faisant l’amour', 'applaudir les ébats de ses voisins');
AC('adulte', 'dire merci après l’amour', 'demander une note après l’amour');
AP('adulte', 'pleurer juste après l’amour', 'commander à manger juste après l’amour');
AC('adulte', 'recoucher « une dernière fois » avec son ex', 'regretter d’avoir recouché avec son ex');
AP('adulte', 'embrasser trois personnes en une soirée', 'repartir avec deux personnes d’une soirée');
AP('adulte', 'connaître toutes les positions', 'se bloquer le dos en tentant une position');
AC('adulte', 'se baigner nu devant tout le monde', 'pousser tout le monde à se baigner nu');
AP('adulte', 'montrer ses fesses en soirée', 'photocopier ses fesses au bureau');
AC('adulte', 'refaire un nude pendant une heure', 'envoyer le même nude à plusieurs personnes');
AP('adulte', 'acheter un sextoy énorme', 'demander le remboursement d’un sextoy');
AP('adulte', 'avoir un sextoy qui vibre dans sa valise', 'oublier un sextoy à l’hôtel');
AP('adulte', 'oublier un sextoy chez {joueur}', 'emprunter un sextoy à {joueur}');
AC('adulte', 'raconter ses nuits à tout le monde', 'inventer des nuits torrides');
AC('adulte', 'oublier le prénom d’un coup d’un soir', 'ajouter un coup d’un soir sur LinkedIn');
AP('adulte', 'coucher avec quelqu’un à un mariage', 'draguer le jour de son propre mariage');
AC('adulte', 'faire un suçon bien visible', 'exhiber fièrement un suçon');
AP('adulte', 'avoir une panne au lit', 'rire d’une panne au lit');
AP('adulte', 'oublier le nombre de ses partenaires', 'gonfler le nombre de ses partenaires');
AP('adulte', 'se faire dépister après chaque soirée', 'ne jamais s’être fait dépister');
AP('adulte', 'se raser intégralement', 'se blesser en rasant ses parties intimes');
AP('adulte', 'acheter des préservatifs XL pour frimer', 'rougir en achetant des préservatifs');
AC('adulte', 'envoyer un sexto en pleine réunion', 'envoyer un sexto à la mauvaise personne');
AP('adulte', 'faire un rêve coquin sur {joueur}', 'avouer un rêve coquin à {joueur}');
AP('adulte', 'participer à une orgie', 'organiser une orgie où personne ne vient');
AC('adulte', 'accepter direct un plan à trois', 'se sentir de trop dans un plan à trois');
AP('adulte', 'avoir un préservatif périmé sur soi', 'chercher un préservatif pendant dix minutes');
AP('adulte', 'liker tout le monde sur Tinder', 'garder Tinder en étant en couple');
AC('adulte', 'faire l’amour en silence chez des amis', 'se faire griller au lit chez des amis');
AP('adulte', 'avoir un historique internet inavouable', 'effacer son historique en panique');
AC('adulte', 'tenter un jeu de rôle au lit', 'avoir un fou rire en plein jeu de rôle au lit');
AP('adulte', 'dormir nu chez des amis', 'traverser nu le salon de ses amis');
AP('adulte', 'avoir envie de sexe là, tout de suite', 'avoir fait l’amour pas plus tard que ce matin');
AP('adulte', 'porter un string là, tout de suite', 'perdre son string en soirée');

export const FAMILIES = FAMILY_LIST.map((family, index) => ({ id: `q${index + 1}`, ...family }));

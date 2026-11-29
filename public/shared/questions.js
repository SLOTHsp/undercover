// Catalogue des questions.
//
// Chaque entrée est une « famille » dont le jeu tire deux questions proches.
//
//   P(niveau, fin1, fin2)  → « Qui de nous pourrait … ? »
//   D(niveau, fin1, fin2)  → « Qui de nous a déjà … ? »
//   H(niveau, fin1, fin2)  → « Qui de nous déteste le plus … ? »
//   V(niveau, phrase, [choix1, choix2])  → phrase libre avec {a}
//   F(niveau, phrase, [a1, a2], [b1, b2])  → deux détails croisés : les deux
//       questions tirées ne diffèrent que par UN détail.
//
// niveau : 'soft', 'trash' ou 'adulte' (+18).
// {joueur} est remplacé par le prénom d’un participant tiré au sort
// (« de {joueur} » devient « d’Alice » tout seul).
//
// Règles : des questions courtes en majorité, et aucun membre de la famille.
// Ajoutez les vôtres à la fin de la liste.

const FAMILY_LIST = [];
const F = (l, s, a, b) => FAMILY_LIST.push({ l, s, a, b });
const V = (l, s, a) => FAMILY_LIST.push({ l, s, a });
const P = (l, ...a) => V(l, 'Qui de nous pourrait {a} ?', a);
const D = (l, ...a) => V(l, 'Qui de nous a déjà {a} ?', a);
const H = (l, ...a) => V(l, 'Qui de nous déteste le plus {a} ?', a);

/* ─────────────────────────── Soft ─────────────────────────── */

P('soft', 'pleurer devant un dessin animé', 'pleurer devant une pub');
P('soft', 'parler à son chien comme à un humain', 'parler à ses plantes');
P('soft', 'oublier son propre anniversaire', 'oublier l’anniversaire de {joueur}');
P('soft', 's’endormir au cinéma', 's’endormir en boîte');
P('soft', 'rire à un enterrement', 'pleurer à un mariage');
P('soft', 'adopter une chèvre', 'adopter un serpent');
P('soft', 'claquer son salaire en fringues', 'claquer son salaire en bouffe');
P('soft', 'devenir millionnaire', 'finir à découvert à vie');
P('soft', 'survivre à une apocalypse zombie', 'mourir en premier dans un film d’horreur');
P('soft', 'participer à une télé-réalité', 'participer à un jeu télé');
P('soft', 'devenir célèbre pour une bêtise', 'devenir célèbre pour son talent');
P('soft', 'se perdre avec le GPS', 'se tromper de train');
P('soft', 'rater son avion', 'oublier son passeport');
P('soft', 'enfermer ses clés chez soi', 'perdre son téléphone');
P('soft', 'mettre le feu à la cuisine', 'inonder la salle de bain');
P('soft', 'foncer dans une porte vitrée', 'tomber dans les escaliers');
P('soft', 'marcher dans une crotte', 'se prendre un poteau');
P('soft', 'rester coincé dans un ascenseur', 'rester coincé dans des toilettes');
P('soft', 'arriver en retard à son mariage', 'oublier les alliances à un mariage');
P('soft', 'tout plaquer pour élever des moutons', 'tout plaquer pour ouvrir un bar');
P('soft', 'partir vivre au bout du monde', 'ne jamais quitter Toulouse');
P('soft', 'rejoindre une secte', 'créer sa propre secte');
P('soft', 'croire à un complot', 'inventer un complot');
P('soft', 'parler aux fantômes', 'croire aux extraterrestres');
P('soft', 'devenir président', 'finir en prison');
P('soft', 'courir un marathon sans entraînement', 's’abonner à la salle sans jamais y aller');
P('soft', 'se faire tatouer sur un coup de tête', 'se raser le crâne sur un coup de tête');
P('soft', 'mentir sur son CV', 'mentir à son patron');
P('soft', 's’endormir au travail', 'démissionner par SMS');
P('soft', 'se tromper de groupe en envoyant un message', 'répondre à tous par erreur au boulot');
P('soft', 'faire semblant de connaître un film', 'faire semblant d’aimer un cadeau');
P('soft', 'annuler au dernier moment', 'ne jamais répondre aux messages');
P('soft', 's’incruster à une soirée', 'partir sans dire au revoir');
P('soft', 'manger un truc tombé par terre', 'manger un yaourt périmé');
P('soft', 'piquer dans l’assiette des autres', 'cacher sa nourriture');
P('soft', 'se battre pour la dernière part de pizza', 'se battre pour une place assise');
P('soft', 'chanter à tue-tête dans le métro', 'danser seul dans la rue');
P('soft', 'pleurer au karaoké', 'monopoliser le micro au karaoké');
P('soft', 'se faire arnaquer sur internet', 'acheter un truc inutile à 3 h du matin');
P('soft', 'devenir influenceur', 'insulter un influenceur');
P('soft', 'googler son propre nom', 'liker ses propres photos');
P('soft', 'supprimer une photo faute de likes', 'passer une heure à choisir un filtre');
P('soft', 'porter le même jean toute la semaine', 'sortir en pyjama');
P('soft', 'péter et accuser le chien', 'roter à table sans gêne');
P('soft', 'draguer pour éviter une amende', 'draguer pour entrer en boîte');
P('soft', 'dire « chocolatine » à un Parisien', 'dire « pain au chocolat » à Toulouse');
P('soft', 'se perdre place du Capitole', 'se perdre dans le métro de Toulouse');
P('soft', 'rater le dernier métro', 'frauder dans le métro');
P('soft', 'pleurer pour un match de rugby', 'faire semblant de suivre le rugby');
V('soft', 'Qui de nous pourrait manger {a} tous les jours ?', ['du cassoulet', 'un kebab']);
V('soft', 'Qui de nous pourrait avoir peur {a} ?', ['d’un pigeon', 'd’une araignée']);
V('soft', 'Qui de nous pourrait faire tomber son téléphone {a} ?', ['dans les toilettes', 'dans la Garonne']);
V('soft', 'Qui de nous est le plus {a} ?', ['radin', 'dépensier']);
V('soft', 'Qui de nous est le plus {a} ?', ['mauvais perdant', 'mauvais gagnant']);
V('soft', 'Qui de nous est le plus susceptible de {a} pour rien ?', ['bouder', 's’énerver']);
V('soft', 'Qui de nous raconte le plus {a} ?', ['de mensonges', 'sa vie']);
V('soft', 'Qui de nous a la pire {a} ?', ['playlist', 'façon de danser']);
V('soft', 'Qui de nous cuisine le plus {a} ?', ['mal', 'gras']);
V('soft', 'Qui de nous conduit le plus {a} ?', ['mal', 'vite']);
D('soft', 'fait semblant d’être au téléphone', 'changé de trottoir pour éviter quelqu’un');
D('soft', 'envoyé une capture à la mauvaise personne', 'envoyé un vocal à la mauvaise personne');
D('soft', 'ri au pire moment', 'pleuré au travail');
D('soft', 'menti sur son âge', 'menti sur sa taille');
D('soft', 'triché à un examen', 'triché à un jeu de société');
D('soft', 'volé un verre dans un bar', 'volé une serviette à l’hôtel');
D('soft', 'oublié le prénom d’un date', 'confondu deux amis');
D('soft', 'cassé un objet et accusé quelqu’un', 'offert un cadeau déjà reçu');
H('soft', 'faire la vaisselle', 'faire le ménage');
H('soft', 'les gens qui mâchent la bouche ouverte', 'les gens qui parlent super fort');
H('soft', 'se lever tôt', 'se coucher tôt');
H('soft', 'perdre', 'avoir tort');
H('soft', 'partager sa bouffe', 'prêter ses affaires');
V('soft', 'Qui de nous déteste secrètement {a} de {joueur} ?', ['la cuisine', 'les goûts musicaux']);

P('soft', 'oublier un enregistrement vocal en cours', 'envoyer un vocal de dix minutes');
P('soft', 'se faire bannir d’un buffet à volonté', 'ramener le buffet dans son sac');
P('soft', 'faire un malaise devant une prise de sang', 'faire un malaise devant une araignée');
P('soft', 'se faire passer pour une star', 'demander un selfie à la mauvaise star');
P('soft', 'gagner au loto et ne rien dire', 'gagner au loto et tout perdre en un mois');
P('soft', 'croire une info totalement bidon', 'partager une chaîne de messages');
P('soft', 'parler tout seul dans la rue', 'répondre à quelqu’un qui ne lui parlait pas');
P('soft', 'rire à sa propre blague', 'ne rien comprendre à la blague');
P('soft', 'se tromper de voiture en montant', 'oublier où il est garé');
P('soft', 'se faire mordre par un canard', 'se faire voler son sandwich par une mouette');
P('soft', 'se casser une jambe en dansant', 'se casser une jambe en trottinette');
P('soft', 'pleurer en perdant à Mario Kart', 'jeter la manette de rage');
P('soft', 'passer 24 heures sans sortir du lit', 'passer 24 heures sans téléphone');
P('soft', 'commander à manger trois fois par jour', 'manger des pâtes pendant un mois');
P('soft', 'brûler des pâtes', 'servir un poulet encore cru');
P('soft', 'se mettre à pleurer devant son banquier', 'se mettre à rire devant un contrôleur');
P('soft', 'demander à parler au responsable', 'dire « c’est très bon » alors que c’est immonde');
P('soft', 'faire un discours alors que personne n’a rien demandé', 'applaudir quand l’avion atterrit');
D('soft', 'fait un signe à quelqu’un qui saluait un autre', 'répondu « toi aussi » à un « bon appétit »');
D('soft', 'envoyé un « je t’aime » par erreur', 'raccroché au nez de son boss par erreur');
D('soft', 'pleuré devant un film de Noël', 'quitté un cinéma en plein film');
D('soft', 'fait semblant de dormir pour éviter quelque chose', 'inventé une panne de réveil');
V('soft', 'Qui de nous est le plus accro à {a} ?', ['son téléphone', 'la malbouffe']);
V('soft', 'Qui de nous met le plus de temps à {a} ?', ['se préparer', 'répondre à un message']);
V('soft', 'Qui de nous perd le plus souvent {a} ?', ['ses clés', 'sa dignité']);
V('soft', 'Qui de nous ferait le pire {a} ?', ['colocataire', 'compagnon de voyage']);
V('soft', 'Qui de nous ferait le meilleur {a} ?', ['escroc', 'espion']);
H('soft', 'attendre', 'être en retard');
H('soft', 'les surprises', 'les photos de groupe');

F('soft', 'Qui de nous pourrait sauter {a} {b} ?',
  ['habillé', 'nu'], ['dans une piscine', 'dans la Garonne']);
F('soft', 'Qui de nous pourrait finir {a} avec {b} ?',
  ['au poste', 'aux urgences'], ['{joueur}', 'un inconnu']);
F('soft', 'Qui de nous pourrait pleurer {a} à {b} ?',
  ['de joie', 'de rage'], ['un concert', 'un match']);

/* ─────────────────────────── Trash ─────────────────────────── */

P('trash', 'vomir dans un Uber', 'vomir dans le métro');
P('trash', 'vomir sur {joueur}', 'vomir dans le lit de {joueur}');
P('trash', 'faire pipi dans une piscine', 'faire pipi sous la douche');
P('trash', 'faire pipi au lit après une cuite', 'faire pipi dans une plante après une cuite');
P('trash', 'faire caca derrière un buisson', 'faire caca dans la mer');
P('trash', 'boucher les toilettes chez {joueur}', 'boucher les toilettes à un date');
P('trash', 'ne pas se laver les mains aux toilettes', 'laisser les toilettes dans un sale état');
P('trash', 'porter le même slip trois jours', 'passer une semaine sans se doucher');
P('trash', 'puer des pieds', 'puer de la gueule');
P('trash', 'renifler ses chaussettes', 'manger ses crottes de nez');
P('trash', 'péter au lit et rabattre la couette', 'péter pendant un date');
P('trash', 'roter au visage de quelqu’un', 'péter sur quelqu’un');
P('trash', 'manger dans une poubelle', 'lécher des toilettes pour 1 000 euros');
P('trash', 'manger de la pâtée pour chat', 'boire l’eau d’un vase');
P('trash', 'finir ivre mort à Saint-Pierre', 'finir ivre mort avant 22 h');
P('trash', 'dormir ivre sur un banc', 'dormir ivre dans une cage d’escalier');
P('trash', 'finir à l’hôpital après un pari', 'finir au poste après un pari');
P('trash', 'insulter un policier', 'insulter un videur');
P('trash', 'se faire virer d’une boîte', 'se faire virer d’un mariage');
P('trash', 'déclencher une bagarre', 'se cacher pendant une bagarre');
P('trash', 'se battre avec un inconnu', 'se battre avec un pigeon');
P('trash', 'mordre quelqu’un en soirée', 'gifler quelqu’un en soirée');
P('trash', 'finir à poil en soirée', 'finir en slip place du Capitole');
P('trash', 'uriner place du Capitole', 'uriner dans le métro toulousain');
P('trash', 'ghoster après un an de relation', 'rompre par SMS');
P('trash', 'tromper sa moitié', 'pardonner une tromperie');
P('trash', 'fouiller le téléphone de sa moitié', 'changer le mot de passe Netflix de son ex');
P('trash', 'retourner avec son ex', 'insulter son ex à 3 h du matin');
P('trash', 'pleurer sur un trottoir pour son ex', 'brûler les affaires de son ex');
P('trash', 'créer un faux compte pour stalker son ex', 'liker par erreur une vieille photo de son ex');
P('trash', 'draguer la moitié d’un ami', 'draguer le patron d’un ami');
P('trash', 'trahir {joueur} pour 10 000 euros', 'trahir {joueur} pour un plan cul');
P('trash', 'balancer les secrets de {joueur}', 'inventer une rumeur sur {joueur}');
P('trash', 'critiquer quelqu’un après l’avoir embrassé', 'critiquer un ami dès qu’il part');
P('trash', 'piquer de l’argent à un ami', 'ne jamais rembourser un ami');
P('trash', 'partir sans payer l’addition', 'disparaître au moment de payer sa tournée');
P('trash', 'voler dans un magasin', 'voler un panneau dans la rue');
P('trash', 'simuler une maladie pour sécher le boulot', 'inventer un décès pour sécher le boulot');
P('trash', 'cracher dans le café de son patron', 'cracher dans le verre de son ex');
P('trash', 'se faire virer le premier jour', 'insulter son patron en démissionnant');
P('trash', 'arriver au boulot encore ivre', 'vomir au pot du boulot');
P('trash', 's’incruster à un enterrement pour le buffet', 's’incruster à un mariage pour pécho');
P('trash', 'gâcher un mariage avec un discours ivre', 'gâcher un anniversaire en pleurant');
P('trash', 'parler de son ex pendant tout un date', 's’enfuir d’un date par les toilettes');
P('trash', 'finir en prison en vacances', 'se faire expulser d’un pays');
P('trash', 'se faire tatouer le prénom de son ex', 'se faire tatouer les fesses en étant ivre');
P('trash', 'vendre un rein pour un iPhone', 'vendre un ami pour un iPhone');
V('trash', 'Qui de nous pourrait manger {joueur} en premier {a} ?', ['sur une île déserte', 'juste par curiosité']);
V('trash', 'Qui de nous finira seul avec {a} ?', ['douze chats', 'une poupée gonflable']);
V('trash', 'Qui de nous sent le plus {a} au réveil ?', ['le rat mort', 'la vieille bière']);
V('trash', 'Qui de nous tient le plus mal {a} ?', ['l’alcool', 'sa langue']);
V('trash', 'Qui de nous est le plus {a} quand il a bu ?', ['lourd', 'chaud']);
V('trash', 'Qui de nous est le plus {a} ?', ['hypocrite', 'manipulateur']);
V('trash', 'Qui de nous est le plus {a} ?', ['crade', 'flemmard']);
V('trash', 'Qui de nous a les goûts les plus douteux en {a} ?', ['plans cul', 'fringues']);
D('trash', 'vomi sur quelqu’un', 'vomi dans son sac');
D('trash', 'fait pipi dans la rue', 'fait pipi dans son pantalon');
D('trash', 'eu un accident de caca à l’âge adulte', 'bouché les toilettes d’un ami');
D('trash', 'oublié une soirée entière', 'perdu une chaussure en soirée');
D('trash', 'été recalé d’une boîte', 'été viré d’un bar');
D('trash', 'fini en garde à vue', 'fui devant la police');
D('trash', 'embrassé l’ex d’un ami', 'embrassé deux personnes dans la même soirée');
D('trash', 'menti sur l’endroit où il passait la nuit', 'menti sur le nombre de ses ex');
D('trash', 'lu les messages de quelqu’un en cachette', 'envoyé un message avec le téléphone d’un autre');
D('trash', 'ramassé un mégot pour le fumer', 'fini le verre d’un inconnu');
H('trash', 'la nouvelle moitié de son ex', 'l’ex de sa moitié');
V('trash', 'Qui de nous déteste secrètement {a} de {joueur} ?', ['le rire', 'les stories']);

P('trash', 'se moucher dans les draps d’un autre', 's’essuyer les mains sur les rideaux');
P('trash', 'utiliser la brosse à dents d’un autre', 'utiliser le rasoir d’un autre');
P('trash', 'percer le bouton de quelqu’un d’autre', 'sentir ses propres aisselles en public');
P('trash', 'remettre un slip sale', 'sortir sans slip faute de lessive');
P('trash', 'pisser dans une bouteille par flemme', 'pisser dans l’évier par flemme');
P('trash', 'faire caca la porte ouverte', 'prendre une photo de son caca');
P('trash', 'avoir la diarrhée à un premier date', 'péter en soulevant des poids à la salle');
P('trash', 'vomir et reprendre un verre', 's’endormir la tête dans les toilettes');
P('trash', 'manger un kebab ramassé par terre', 'lécher la table d’un bar');
P('trash', 'boire un fond de verre inconnu', 'boire cul sec dans une chaussure');
P('trash', 'se réveiller dans une autre ville', 'se réveiller dans le jardin d’un inconnu');
P('trash', 'envoyer 20 messages ivre à son crush', 'appeler son ex en pleurant');
P('trash', 'se mettre torse nu après deux verres', 'pleurer après deux verres');
P('trash', 'monter sur le bar pour danser', 'se faire porter dehors par un videur');
P('trash', 'draguer un policier', 'draguer son dentiste la bouche ouverte');
P('trash', 'quitter quelqu’un le jour de son anniversaire', 'rompre juste avant les vacances');
P('trash', 'sortir avec deux personnes en même temps', 'se remettre dix fois avec le même ex');
P('trash', 'se venger d’un ex sur les réseaux', 'rester ami avec un ex pour l’espionner');
P('trash', 'mentir pendant un an sur son métier', 'mentir pendant un an sur son célibat');
P('trash', 'abandonner un ami ivre', 'filmer un ami ivre au lieu de l’aider');
P('trash', 'ruiner une amitié pour un crush', 'ruiner une amitié pour de l’argent');
P('trash', 'rire de quelqu’un qui tombe', 'filmer quelqu’un qui tombe');
P('trash', 'dénoncer un ami pour éviter une amende', 'accuser un ami à sa place');
V('trash', 'Qui de nous a l’haleine la plus {a} ?', ['mortelle au réveil', 'chargée en soirée']);
V('trash', 'Qui de nous devient le plus {a} après trois verres ?', ['violent', 'collant']);
V('trash', 'Qui de nous est le plus {a} en amour ?', ['toxique', 'jaloux']);
V('trash', 'Qui de nous ment le plus à {a} ?', ['sa moitié', 'ses amis']);
V('trash', 'Qui de nous a la chambre la plus {a} ?', ['crade', 'glauque']);
D('trash', 'pleuré ivre dans les toilettes', 'vomi dans un taxi');
D('trash', 'trompé quelqu’un', 'été le plan caché de quelqu’un');
D('trash', 'supprimé des messages avant de prêter son téléphone', 'fait une capture pour la montrer à tout le monde');
H('trash', 'ramasser le vomi des autres', 'nettoyer les toilettes des autres');

F('trash', 'Qui de nous pourrait envoyer un {a} à son {b} ?',
  ['pavé bourré', 'vocal en pleurant'], ['ex', 'boss']);
F('trash', 'Qui de nous pourrait se réveiller {a} avec {b} ?',
  ['aux Carmes', 'à Jean-Jaurès'], ['une seule chaussure', 'un tatouage inconnu']);
F('trash', 'Qui de nous pourrait draguer {a} de {b} ?',
  ['l’ex', 'le crush'], ['{joueur}', 'son meilleur ami']);
F('trash', 'Qui de nous pourrait faire pipi {a} de {b} ?',
  ['dans la piscine', 'dans la douche'], ['{joueur}', 'son boss']);

/* ─────────────────────────── +18 ─────────────────────────── */

P('adulte', 'coucher avec son ex', 'coucher avec l’ex de {joueur}');
P('adulte', 'coucher pour avoir une promotion', 'coucher pour ne plus payer de loyer');
P('adulte', 'coucher pour 100 000 euros', 'coucher pour une voiture de luxe');
P('adulte', 'coucher le premier soir', 'coucher avant même le premier verre');
P('adulte', 'coucher avec un inconnu en vacances', 'coucher avec son voisin');
P('adulte', 'coucher avec un collègue', 'coucher avec son boss');
P('adulte', 'coucher dans les toilettes d’un bar', 'coucher dans une cabine d’essayage');
P('adulte', 'coucher dans un ascenseur', 'coucher dans un avion');
P('adulte', 'faire l’amour dans une voiture', 'faire l’amour dans la nature');
P('adulte', 'faire l’amour sur la plage', 'faire l’amour au bord du canal du Midi');
P('adulte', 'coucher chez {joueur} pendant une soirée', 'coucher dans le lit de {joueur}');
P('adulte', 'se faire griller en pleine action', 'se faire griller en plein plaisir solitaire');
P('adulte', 's’endormir pendant les préliminaires', 's’endormir en plein acte');
P('adulte', 'éclater de rire en plein acte', 'pleurer juste après l’amour');
P('adulte', 'dire le mauvais prénom au lit', 'dire son propre prénom au lit');
P('adulte', 'simuler un orgasme', 'simuler un mal de tête pour éviter le sexe');
P('adulte', 'garder ses chaussettes au lit', 'laisser la télé allumée en plein acte');
P('adulte', 'décrocher son téléphone en pleine action', 'regarder son téléphone en plein acte');
P('adulte', 'proposer un plan à trois', 'accepter un plan à quatre');
P('adulte', 'participer à une orgie', 'tenir la chandelle dans une orgie');
P('adulte', 'aller dans un club libertin', 'aller sur une plage naturiste');
P('adulte', 'tourner une sextape', 'perdre sa sextape');
P('adulte', 'envoyer un nude par erreur', 'envoyer un nude sans montrer son visage');
P('adulte', 'ouvrir un OnlyFans', 's’abonner à un OnlyFans');
P('adulte', 'vendre ses photos de pieds', 'vendre ses sous-vêtements portés');
P('adulte', 'devenir acteur porno', 'devenir strip-teaseur');
P('adulte', 'faire un strip-tease en soirée', 'montrer ses fesses en soirée');
P('adulte', 'avoir un tiroir plein de sextoys', 'donner un prénom à son sextoy');
P('adulte', 'oublier un sextoy chez {joueur}', 'emprunter un sextoy à {joueur}');
P('adulte', 'se faire fouiller à l’aéroport pour un sextoy', 'avoir un sextoy qui vibre dans sa valise');
P('adulte', 'sortir sans sous-vêtements', 'perdre ses sous-vêtements en soirée');
P('adulte', 'réclamer une fessée', 'réclamer qu’on lui tire les cheveux');
P('adulte', 'sortir les menottes le premier soir', 'sortir un déguisement le premier soir');
P('adulte', 'avoir un fétichisme des pieds', 'avoir un fétichisme très bizarre');
P('adulte', 'sucer des orteils', 'lécher une aisselle');
P('adulte', 'avoir trois plans cul en même temps', 'confondre ses plans cul');
P('adulte', 'rappeler un très mauvais coup', 'ne jamais rappeler un très bon coup');
P('adulte', 'noter ses ex au lit', 'raconter ses nuits à tout le monde');
P('adulte', 'fuir au réveil après un coup d’un soir', 'tomber amoureux après un coup d’un soir');
P('adulte', 'se réveiller à côté d’un inconnu', 'se réveiller à côté de {joueur}');
P('adulte', 'attraper des morpions', 'attraper une mycose');
P('adulte', 'se blesser en faisant l’amour', 'casser un lit en faisant l’amour');
P('adulte', 'regarder du porno au travail', 'regarder du porno dans le train');
P('adulte', 'sortir avec quelqu’un de deux fois son âge', 'se marier pour l’argent');
P('adulte', 'tenir un an sans sexe', 'ne pas tenir une semaine sans sexe');
P('adulte', 'fantasmer sur {joueur}', 'rêver de {joueur} sans vêtements');
P('adulte', 'embrasser {joueur} après deux verres', 'finir au lit avec {joueur}');
V('adulte', 'Qui de nous est le plus nul {a} ?', ['au lit', 'pour draguer']);
V('adulte', 'Qui de nous est le plus bruyant {a} ?', ['au lit', 'aux toilettes']);
V('adulte', 'Qui de nous tient le moins longtemps {a} ?', ['au lit', 'en soirée']);
V('adulte', 'Qui de nous a le plus gros appétit {a} ?', ['sexuel', 'après l’amour']);
V('adulte', 'Qui de nous pourrait coucher avec {a} ?', ['deux personnes le même jour', 'deux amis du même groupe']);
V('adulte', 'Qui de nous a le plus de chances d’avoir {a} ?', ['des menottes sous son lit', 'un fouet dans son placard']);
V('adulte', 'Qui de nous cache le pire {a} ?', ['historique internet', 'dossier de photos']);
D('adulte', 'envoyé un nude', 'demandé un nude');
D('adulte', 'couché avec quelqu’un sans savoir son prénom', 'oublié avec qui il avait couché');
D('adulte', 'fait l’amour dans un lieu public', 'fait l’amour au travail');
D('adulte', 'couché le premier soir', 'couché avec un ex par ennui');
D('adulte', 'pensé à quelqu’un d’autre en plein acte', 'regretté en plein acte');
D('adulte', 'simulé au lit', 'menti sur ses performances');
D('adulte', 'été surpris tout nu', 'surpris un ami en pleine action');
D('adulte', 'testé un jeu de rôle au lit', 'testé la chantilly au lit');
D('adulte', 'eu une panne au lit', 'ri d’une panne au lit');
D('adulte', 'fait un suçon mal placé', 'caché un suçon avec une écharpe');
H('adulte', 'les préliminaires', 'les câlins après l’amour');
H('adulte', 'faire l’amour le matin', 'faire l’amour après un gros repas');

P('adulte', 'coucher avec deux amis sans qu’ils le sachent', 'coucher avec le crush d’un ami');
P('adulte', 'faire l’amour dans une salle de cinéma', 'faire l’amour dans une piscine publique');
P('adulte', 'coucher dans le lit d’un inconnu en soirée', 'coucher dans la salle de bain en soirée');
P('adulte', 'faire l’amour sur le bureau du patron', 'faire l’amour dans la salle de pause');
P('adulte', 'se faire entendre par les voisins', 'applaudir les voisins pendant leurs ébats');
P('adulte', 'envoyer un message coquin à son boss', 'envoyer un message coquin au livreur');
P('adulte', 'draguer le livreur en peignoir', 'ouvrir au livreur en sous-vêtements');
P('adulte', 'installer un miroir au plafond', 'installer une barre de pole dance chez soi');
P('adulte', 'acheter un sextoy énorme', 'avoir un sextoy pour chaque jour');
P('adulte', 'utiliser du piment en pensant être sexy', 'utiliser de la chantilly périmée au lit');
P('adulte', 'rester coincé avec des menottes', 'perdre la clé des menottes');
P('adulte', 'faire du bruit exprès au lit', 'commenter ses performances en direct');
P('adulte', 'remercier après l’amour', 'demander une note après l’amour');
P('adulte', 'mettre une playlist pour faire l’amour', 'regarder une série pendant l’amour');
P('adulte', 'coucher pour oublier son ex', 'coucher avec son ex « une dernière fois »');
P('adulte', 'avoir un « plan cul » depuis des années', 'tomber amoureux de son plan cul');
P('adulte', 'embrasser trois personnes en une soirée', 'repartir avec deux personnes d’une soirée');
P('adulte', 'tenter le massage « avec finitions »', 'tenter le speed dating libertin');
P('adulte', 'poser nu pour un cours de dessin', 'poser nu pour un calendrier');
P('adulte', 'se baigner nu devant tout le monde', 'faire du camping naturiste');
P('adulte', 'liker du porno avec son compte public', 'laisser un onglet porno ouvert au boulot');
P('adulte', 'connaître toutes les positions', 'ne connaître qu’une seule position');
D('adulte', 'couché avec deux personnes en 24 heures', 'embrassé deux personnes en même temps');
D('adulte', 'envoyé une photo coquine à la mauvaise personne', 'reçu une photo coquine par erreur');
D('adulte', 'fait l’amour en risquant d’être vu', 'été entendu en faisant l’amour');
D('adulte', 'inventé un nombre de partenaires', 'oublié le nombre de ses partenaires');
D('adulte', 'couché avec quelqu’un du boulot', 'couché avec quelqu’un d’une soirée entre amis');
V('adulte', 'Qui de nous est le plus {a} au lit ?', ['égoïste', 'bizarre']);
V('adulte', 'Qui de nous est le plus {a} au lit ?', ['timide', 'dominateur']);
V('adulte', 'Qui de nous parle le plus {a} ?', ['de sexe', 'pendant le sexe']);
V('adulte', 'Qui de nous a eu le plus de {a} ?', ['plans cul', 'râteaux']);
H('adulte', 'dormir après l’amour avec quelqu’un', 'discuter après l’amour');

F('adulte', 'Qui de nous pourrait coucher avec {a} {b} ?',
  ['son ex', 'un inconnu'], ['par ennui', 'pour se venger']);
F('adulte', 'Qui de nous pourrait faire l’amour dans {a} en {b} ?',
  ['un parking', 'une cabine d’essayage'], ['plein jour', 'pleine soirée']);
F('adulte', 'Qui de nous pourrait s’endormir {a} avec {b} ?',
  ['avant l’acte', 'pendant l’acte'], ['son crush', 'un coup d’un soir']);
F('adulte', 'Qui de nous pourrait avoir un plan cul avec {a} de {b} ?',
  ['le boss', 'l’ex'], ['{joueur}', 'son meilleur ami']);

export const FAMILIES = FAMILY_LIST.map((family, index) => ({ id: `q${index + 1}`, ...family }));

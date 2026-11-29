// Catalogue des questions.
//
// Chaque famille croise deux éléments (a et b) et donne donc 4 questions.
// L’application choisit deux questions qui ne diffèrent que par UN élément.
//
//   F(niveau, phrase, [a1, a2], [b1, b2])
//
// niveau : 'soft', 'trash' ou 'adulte' (+18).
// {joueur} est remplacé par le prénom d’un participant tiré au sort
// (« de {joueur} » devient « d’Alice » tout seul).
// Ajoutez vos familles à la fin de la liste.

const FAMILY_LIST = [];
const F = (l, s, a, b) => FAMILY_LIST.push({ l, s, a, b });

/* ───────────── Soft ───────────── */

F('soft', 'Qui de nous pourrait sauter {a} {b} ?',
  ['habillé', 'nu'], ['dans une piscine', 'dans la Garonne']);
F('soft', 'Qui de nous pourrait s’endormir {a} {b} ?',
  ['en plein repas', 'en pleine conversation'], ['chez les parents de {joueur}', 'au premier rendez-vous']);
F('soft', 'Qui de nous pourrait {a} {b} ?',
  ['pleurer', 'avoir un fou rire'], ['à un enterrement', 'à un mariage']);
F('soft', 'Qui de nous pourrait adopter {a} {b} ?',
  ['un chat errant', 'une chèvre'], ['sans prévenir ses colocs', 'après trois verres']);
F('soft', 'Qui de nous pourrait dépenser tout son salaire {a} {b} ?',
  ['en fringues', 'en bouffe'], ['en un week-end', 'en une seule soirée']);
F('soft', 'Qui de nous pourrait se perdre {a} {b} ?',
  ['dans le métro de Toulouse', 'place du Capitole'], ['en étant sobre', 'avec le GPS allumé']);
F('soft', 'Qui de nous pourrait mentir {a} pour {b} ?',
  ['à son patron', 'à sa mère'], ['rester au lit', 'éviter une soirée']);
F('soft', 'Qui de nous pourrait participer à {a} juste pour {b} ?',
  ['une émission de télé-réalité', 'un jeu télé'], ['devenir célèbre', 'gagner de l’argent']);
F('soft', 'Qui de nous pourrait survivre le moins longtemps {a} {b} ?',
  ['sur une île déserte', 'dans une apocalypse zombie'], ['sans téléphone', 'avec {joueur} comme seul allié']);
F('soft', 'Qui de nous pourrait manger {a} {b} ?',
  ['un truc tombé par terre', 'un yaourt périmé'], ['chez {joueur}', 'au resto']);
F('soft', 'Qui de nous pourrait draguer {a} pour {b} ?',
  ['un videur', 'un contrôleur Tisséo'], ['s’en sortir sans payer', 'le simple plaisir']);
F('soft', 'Qui de nous pourrait chanter {a} {b} ?',
  ['à tue-tête', 'en pleurant'], ['dans le métro ligne A', 'au karaoké sans qu’on lui demande']);
F('soft', 'Qui de nous pourrait oublier {a} de {b} ?',
  ['l’anniversaire', 'le prénom'], ['sa moitié', '{joueur}']);
F('soft', 'Qui de nous pourrait finir {a} avec {b} ?',
  ['au poste de police', 'aux urgences'], ['{joueur}', 'un parfait inconnu']);
F('soft', 'Qui de nous pourrait se faire arnaquer par {a} qui promet {b} ?',
  ['un influenceur', 'un inconnu sur internet'], ['la richesse', 'le grand amour']);
F('soft', 'Qui de nous a déjà fait semblant {a} {b} ?',
  ['d’être au téléphone', 'de ne rien voir'], ['pour éviter quelqu’un dans la rue', 'pour ne pas aider à un déménagement']);
F('soft', 'Qui de nous a déjà {a} {b} ?',
  ['envoyé un message', 'envoyé une capture d’écran'], ['à la personne dont il était question', 'au mauvais groupe']);
F('soft', 'Qui de nous déteste le plus {a} {b} ?',
  ['faire la vaisselle', 'sortir les poubelles'], ['après une soirée', 'chez {joueur}']);
F('soft', 'Qui de nous déteste le plus les gens qui {a} {b} ?',
  ['mâchent la bouche ouverte', 'parlent super fort'], ['au cinéma', 'dans le métro']);
F('soft', 'Qui de nous déteste secrètement {a} de {b} ?',
  ['la cuisine', 'les goûts musicaux'], ['{joueur}', 'sa propre famille']);
F('soft', 'Qui de nous pourrait dire « chocolatine » {a} pour {b} ?',
  ['en plein Paris', 'à un Parisien'], ['déclencher une bagarre', 'se sentir chez soi']);
F('soft', 'Qui de nous pourrait ruiner {a} de {b} en parlant trop ?',
  ['une surprise', 'un premier date'], ['{joueur}', 'son meilleur ami']);
F('soft', 'Qui de nous pourrait tout plaquer pour {a} {b} ?',
  ['élever des moutons', 'ouvrir un bar'], ['en Ariège', 'à Bali']);
F('soft', 'Qui de nous pourrait arriver avec trois heures de retard {a} de {b} ?',
  ['au mariage', 'à l’anniversaire'], ['{joueur}', 'sa propre mère']);
F('soft', 'Qui de nous pourrait se battre pour {a} {b} ?',
  ['la dernière part de pizza', 'un plaid'], ['avec {joueur}', 'avec sa propre grand-mère']);
F('soft', 'Qui de nous pourrait péter {a} et accuser {b} ?',
  ['dans un ascenseur', 'en plein cours de yoga'], ['son voisin', 'le chien']);
F('soft', 'Qui de nous pourrait faire tomber son téléphone {a} en {b} ?',
  ['dans les toilettes', 'dans la Garonne'], ['faisant un selfie', 'envoyant un vocal']);
F('soft', 'Qui de nous a déjà ri {a} alors que {b} ?',
  ['d’une chute', 'd’une mauvaise nouvelle'], ['ce n’était vraiment pas le moment', 'tout le monde pleurait']);

/* ───────────── Trash ───────────── */

F('trash', 'Qui de nous pourrait vomir {a} {b} ?',
  ['sur le canapé', 'dans le lit'], ['de {joueur}', 'de ses beaux-parents']);
F('trash', 'Qui de nous pourrait faire pipi {a} {b} ?',
  ['dans la piscine', 'dans la douche'], ['de {joueur}', 'des parents de {joueur}']);
F('trash', 'Qui de nous pourrait {a} {b} sans le dire à personne ?',
  ['boucher les toilettes', 'casser la lunette des toilettes'], ['chez {joueur}', 'à un premier rendez-vous']);
F('trash', 'Qui de nous pourrait finir complètement bourré {a} et dormir {b} ?',
  ['à Saint-Pierre', 'place Saint-Cyprien'], ['sur un banc', 'chez la mère de {joueur}']);
F('trash', 'Qui de nous pourrait envoyer {a} à {b} à 3 h du matin ?',
  ['un pavé bourré', 'un vocal en pleurant'], ['son ex', 'son patron']);
F('trash', 'Qui de nous serait capable de faire un date avec {a} de {b} ?',
  ['la mère', 'le père'], ['{joueur}', 'son ex']);
F('trash', 'Qui de nous serait capable de {a} {b} ?',
  ['piquer de l’argent', 'voler une bouteille'], ['à {joueur}', 'à sa propre grand-mère']);
F('trash', 'Qui de nous pourrait insulter {a} {b} ?',
  ['un policier', 'un videur'], ['complètement bourré', 'à jeun']);
F('trash', 'Qui de nous pourrait {a} {b} ?',
  ['se faire virer', 'se faire expulser'], ['d’un mariage', 'd’une soirée chez {joueur}']);
F('trash', 'Qui de nous pourrait passer trois jours sans {a} {b} ?',
  ['se doucher', 'changer de slip'], ['en s’en vantant', 'et aller à un date quand même']);
F('trash', 'Qui de nous serait capable de trahir {a} pour {b} ?',
  ['{joueur}', 'sa propre famille'], ['10 000 euros', 'un plan cul']);
F('trash', 'Qui de nous pourrait se retrouver en slip {a} après {b} ?',
  ['place du Capitole', 'sur les quais de la Daurade'], ['un pari idiot', 'une soirée trop arrosée']);
F('trash', 'Qui de nous pourrait ruiner {a} avec un discours {b} ?',
  ['le mariage de {joueur}', 'un repas de famille'], ['complètement ivre', 'qui balance tous les secrets']);
F('trash', 'Qui de nous pourrait critiquer {a} de {b} en pensant avoir raccroché ?',
  ['la tête', 'la vie sexuelle'], ['{joueur}', 'son patron']);
F('trash', 'Qui de nous pourrait pleurer {a} {b} ?',
  ['dans les toilettes d’un bar', 'en plein milieu de la rue'], ['à cause de son ex', 'à cause d’un kebab tombé par terre']);
F('trash', 'Qui de nous serait capable de ghoster {a} après {b} ?',
  ['{joueur}', 'l’amour de sa vie'], ['une seule nuit', 'trois ans de relation']);
F('trash', 'Qui de nous pourrait se battre avec {a} {b} ?',
  ['un pigeon', 'un inconnu'], ['devant un kebab', 'à la sortie de boîte']);
F('trash', 'Qui de nous pourrait simuler {a} pour {b} ?',
  ['une maladie grave', 'la mort d’un proche'], ['ne pas aller bosser', 'se faire plaindre']);
F('trash', 'Qui de nous pourrait manger {a} {b} pour 50 euros ?',
  ['une croquette pour chien', 'un cheveu'], ['chez {joueur}', 'sans hésiter une seconde']);
F('trash', 'Qui de nous pourrait draguer {a} {b} ?',
  ['l’ex', 'le nouveau crush'], ['de {joueur}', 'de son propre meilleur ami']);
F('trash', 'Qui de nous pourrait finir en garde à vue pour avoir {a} {b} ?',
  ['uriné', 'couru tout nu'], ['sur la place du Capitole', 'dans le métro de Toulouse']);
F('trash', 'Qui de nous pourrait puer {a} {b} ?',
  ['des pieds', 'de la gueule'], ['au point de vider une pièce', 'et ne pas s’en rendre compte']);
F('trash', 'Qui de nous a déjà vomi {a} {b} ?',
  ['sur quelqu’un', 'dans son sac'], ['en pleine soirée', 'dans les transports']);
F('trash', 'Qui de nous a déjà fait pipi {a} {b} ?',
  ['dans la rue', 'dans son lit'], ['après une cuite', 'à cause d’un fou rire']);
F('trash', 'Qui de nous a déjà menti à {a} sur {b} ?',
  ['{joueur}', 'sa moitié'], ['l’endroit où il passait la nuit', 'le nombre de ses ex']);
F('trash', 'Qui de nous s’est déjà fait recaler {a} {b} ?',
  ['d’une boîte', 'd’un date'], ['à cause de sa tenue', 'à cause de son haleine']);
F('trash', 'Qui de nous a déjà stalké {a} de {b} jusqu’à 4 h du matin ?',
  ['l’ex', 'le nouveau copain ou la nouvelle copine'], ['son crush', '{joueur}']);
F('trash', 'Qui de nous déteste le plus {a} de {b} ?',
  ['le nouveau copain ou la nouvelle copine', 'la façon de s’habiller'], ['{joueur}', 'son ex']);
F('trash', 'Qui de nous déteste secrètement {a} de {b} ?',
  ['le rire', 'les stories'], ['{joueur}', 'la personne à sa gauche']);
F('trash', 'Qui de nous serait le premier à manger {a} de {b} en cas de famine ?',
  ['les fesses', 'les doigts de pied'], ['{joueur}', 'son meilleur ami']);
F('trash', 'Qui de nous pourrait faire caca {a} {b} ?',
  ['dans un seau', 'derrière un buisson'], ['à la Prairie des Filtres', 'à une soirée chez {joueur}']);
F('trash', 'Qui de nous pourrait envoyer par erreur {a} {b} ?',
  ['un nude', 'un audio très explicite'], ['au groupe de famille', 'à son patron']);
F('trash', 'Qui de nous serait capable d’inviter {a} {b} juste pour foutre le bordel ?',
  ['l’ex de {joueur}', 'la mère de {joueur}'], ['à son anniversaire', 'en boîte']);
F('trash', 'Qui de nous pourrait revendre {a} de {b} sur Leboncoin ?',
  ['les cadeaux', 'les sous-vêtements'], ['son ex', '{joueur}']);
F('trash', 'Qui de nous pourrait se réveiller {a} avec {b} ?',
  ['dans un buisson des Carmes', 'dans un hall d’immeuble à Jean-Jaurès'], ['une seule chaussure', 'un tatouage inconnu']);
F('trash', 'Qui de nous pourrait cracher {a} de {b} pour se venger ?',
  ['dans le verre', 'dans le plat'], ['{joueur}', 'son patron']);
F('trash', 'Qui de nous pourrait ruiner {a} en {b} ?',
  ['un premier date', 'une rencontre avec les beaux-parents'], ['parlant de son ex', 'rotant à table']);
F('trash', 'Qui de nous a le plus de chances de finir {a} à {b} ans ?',
  ['célibataire avec douze chats', 'chez ses parents'], ['40', '60']);
F('trash', 'Qui de nous pourrait balancer le pire secret {a} après {b} ?',
  ['de {joueur}', 'du groupe'], ['deux verres', 'une dispute']);
F('trash', 'Qui de nous pourrait s’incruster {a} pour {b} ?',
  ['à un enterrement', 'au mariage d’inconnus'], ['le buffet', 'pécho']);
F('trash', 'Qui de nous pourrait fouiller {a} de {b} ?',
  ['le téléphone', 'les tiroirs'], ['sa moitié', '{joueur}']);
F('trash', 'Qui de nous sent le plus {a} quand {b} ?',
  ['le rat mort', 'la vieille bière'], ['il se réveille', 'il sort de soirée']);

/* ───────────── +18 ───────────── */

F('adulte', 'Qui de nous pourrait coucher avec {a} {b} ?',
  ['son ex', 'l’ex de {joueur}'], ['un soir de déprime', 'pour se venger']);
F('adulte', 'Qui de nous serait capable de coucher {a} {b} ?',
  ['dans les toilettes', 'sur le canapé'], ['d’un bar de Saint-Pierre', 'de {joueur}']);
F('adulte', 'Qui de nous pourrait faire l’amour {a} {b} ?',
  ['dans une cabine d’essayage', 'dans un parking'], ['en plein après-midi', 'pendant une soirée entre amis']);
F('adulte', 'Qui de nous pourrait pécho {a} de {b} ?',
  ['la mère', 'le père'], ['{joueur}', 'son ex']);
F('adulte', 'Qui de nous pourrait avoir un plan cul avec {a} de {b} ?',
  ['le boss', 'le voisin'], ['{joueur}', 'ses parents']);
F('adulte', 'Qui de nous pourrait ouvrir un compte OnlyFans {a} {b} ?',
  ['avec des photos de ses pieds', 'à visage découvert'], ['pour payer son loyer', 'juste pour le plaisir']);
F('adulte', 'Qui de nous pourrait tourner une sextape {a} et la {b} ?',
  ['avec son ex', 'avec un coup d’un soir'], ['perdre', 'montrer par erreur à sa mère']);
F('adulte', 'Qui de nous pourrait dire {a} {b} ?',
  ['le mauvais prénom', '« maman »'], ['en plein orgasme', 'pendant les préliminaires']);
F('adulte', 'Qui de nous pourrait s’endormir {a} {b} ?',
  ['pendant les préliminaires', 'en plein acte'], ['avec l’amour de sa vie', 'avec un coup d’un soir']);
F('adulte', 'Qui de nous pourrait simuler {a} avec {b} ?',
  ['un orgasme', 'des sentiments'], ['sa moitié', 'un plan cul']);
F('adulte', 'Qui de nous pourrait proposer un plan à trois {a} {b} ?',
  ['à sa moitié', 'à deux inconnus'], ['au premier rendez-vous', 'en plein mariage']);
F('adulte', 'Qui de nous pourrait se faire surprendre {a} par {b} ?',
  ['en train de coucher', 'en pleine séance en solitaire'], ['ses parents', '{joueur}']);
F('adulte', 'Qui de nous pourrait oublier {a} chez {b} ?',
  ['un sextoy', 'ses sous-vêtements'], ['{joueur}', 'ses grands-parents']);
F('adulte', 'Qui de nous pourrait coucher avec quelqu’un {a} {b} ?',
  ['dans la piscine', 'dans le jacuzzi'], ['de {joueur}', 'd’un camping']);
F('adulte', 'Qui de nous pourrait coucher avec {a} pour {b} ?',
  ['son patron', 'son propriétaire'], ['un loyer gratuit à vie', '100 000 euros']);
F('adulte', 'Qui de nous pourrait se retrouver {a} avec {b} ?',
  ['dans un club libertin', 'dans un sauna naturiste'], ['la mère de {joueur}', 'ses collègues']);
F('adulte', 'Qui de nous a le plus de chances d’avoir {a} {b} ?',
  ['un sextoy', 'des menottes'], ['sous son lit', 'dans son sac de voyage']);
F('adulte', 'Qui de nous a déjà envoyé {a} à {b} ?',
  ['un nude', 'un message très chaud'], ['la mauvaise personne', 'son ex en pleine nuit']);
F('adulte', 'Qui de nous a déjà couché avec quelqu’un {a} {b} ?',
  ['sans connaître son prénom', 'en pensant à quelqu’un d’autre'], ['un soir de cuite', 'plus d’une fois']);
F('adulte', 'Qui de nous a déjà fait des cochonneries {a} {b} ?',
  ['dans une voiture', 'dans la nature'], ['près du canal du Midi', 'à deux pas des voisins']);
F('adulte', 'Qui de nous a déjà fantasmé sur {a} de {b} ?',
  ['la mère ou le père', 'l’ex'], ['{joueur}', 'son meilleur ami']);
F('adulte', 'Qui de nous déteste le plus {a} {b} ?',
  ['les préliminaires', 'les câlins'], ['après une longue journée', 'avec un coup d’un soir']);
F('adulte', 'Qui de nous est le plus nul au lit {a} {b} ?',
  ['quand il a bu', 'quand il est sobre'], ['selon son ex', 'selon {joueur}']);
F('adulte', 'Qui de nous pourrait noter {a} de {b} dans un tableau Excel ?',
  ['les performances au lit', 'la taille des attributs'], ['ses ex', 'ses coups d’un soir']);
F('adulte', 'Qui de nous pourrait draguer {a} sur Tinder en {b} ?',
  ['la mère de {joueur}', 'le père de {joueur}'], ['connaissant très bien son identité', 'envoyant une photo torse nu']);
F('adulte', 'Qui de nous pourrait quitter un date pour {a} avec {b} ?',
  ['rentrer coucher', 'aller flirter'], ['son ex', 'la personne qui sert au bar']);
F('adulte', 'Qui de nous pourrait casser {a} en faisant l’amour {b} ?',
  ['un lit', 'un lavabo'], ['chez {joueur}', 'dans une location de vacances']);
F('adulte', 'Qui de nous pourrait demander {a} au pire moment, {b} ?',
  ['une fessée', 'qu’on lui suce les orteils'], ['dès le premier soir', 'à son ex']);
F('adulte', 'Qui de nous pourrait avoir un « petit faible » pour {a} de {b} ?',
  ['les pieds', 'les aisselles'], ['{joueur}', 'son crush']);
F('adulte', 'Qui de nous pourrait finir la soirée {a} avec {b} ?',
  ['au lit', 'sous la douche'], ['deux personnes', 'un ami proche']);

export const FAMILIES = FAMILY_LIST.map((family, index) => ({ id: `f${index + 1}`, ...family }));

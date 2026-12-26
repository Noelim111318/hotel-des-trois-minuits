/* Hôtel des Trois Minuits — l'histoire, entièrement modifiable ici.
 * Une réplique seule est dite par le personnage joué. s = état, s.f = drapeaux.
 * Les cinq lieux gardent les mêmes emplacements (G) aux trois époques :
 * A = 1926 (Anselme), B = 1976 (Mado), C = 2026 (le fantôme).
 */
(function (root) {
  'use strict';
  const say = (w) => (t) => ({ say: w, t });
  const A = say('anselme'), M = say('mado'), F = say('fantome'), N = say('narr');
  const OC = say('octavie'), GA = say('gaspard'), CE = say('celestin'), LU = say('lucie'), LV = say('lucie76'), JO = say('josiane'), PO = say('pommeroy'), TH = say('thierry'), TV = say('thierry26'), SA = say('samia');
  const set = (...k) => ({ set: k }), give = (i) => ({ give: i }), drop = (i) => ({ drop: i }), sfx = (x) => ({ sfx: x }), wait = (ms) => ({ wait: ms });

  const cast = {
    anselme: { n: 'Anselme', an: '1926', room: 'hallA', pos: [330, 154], inv: ['sifflet'], bye: 'Je me retire. À reculons, comme il se doit.' },
    mado: { n: 'Mado', an: '1976', room: 'hallB', pos: [330, 154], inv: ['aspirateur', 'cire'], bye: 'Je vous laisse ma carte.' },
    fantome: { n: 'Le fantôme', an: '2026', room: 'hallC', pos: [330, 154], inv: [], bye: 'Je m’évapore.' },
  };

  /* ------------------------------------------------- Emplacements communs */
  const G = {   // [x, y, largeur, hauteur, où se placer]
    hall: { escalier: [8, 30, 72, 102, 60], cuisine: [96, 60, 34, 72, 113], comptoir: [150, 94, 104, 40, 176], cles: [162, 40, 76, 34, 200], reception: [184, 56, 34, 40, 206], horloge: [268, 34, 26, 98, 281], ascenseur: [308, 30, 64, 102, 340], photo: [386, 46, 38, 30, 402], jardin: [430, 56, 40, 76, 450], tele: [476, 100, 24, 32, 486], machinerie: [506, 62, 34, 70, 520], thierry: [384, 96, 28, 58, 366] },
    cuisine: { hall: [12, 56, 38, 76, 34], monteplats: [66, 50, 40, 48, 86], prise: [110, 106, 14, 16, 118], fourneau: [128, 74, 70, 58, 150], cuisinier: [202, 98, 28, 54, 186], plat: [238, 80, 20, 18, 246], plan: [230, 98, 98, 36, 270], bout: [268, 76, 18, 22, 276], fond: [296, 82, 24, 16, 304], affiche: [212, 34, 32, 40, 226], meuble: [338, 46, 48, 86, 350], samia: [128, 98, 28, 56, 170] },
    chambre: { hall: [12, 56, 38, 76, 34], lit: [78, 88, 88, 46, 124], revue: [112, 86, 24, 12, 124], chevet: [172, 104, 22, 30, 184], mur: [204, 28, 74, 78, 240], parquet: [196, 140, 92, 20, 226], fenetre: [290, 34, 48, 58, 314], critique: [300, 96, 34, 56, 284], armoire: [354, 40, 48, 94, 360] },
    jardin: { hall: [12, 56, 38, 76, 34], verriere: [80, 14, 90, 60, 120], bassin: [84, 104, 62, 32, 112], pot: [182, 104, 54, 34, 172], enfant: [250, 112, 28, 42, 238], coin: [314, 78, 48, 58, 306] },
    machinerie: { hall: [10, 50, 46, 84, 44], etabli: [76, 98, 62, 36, 108], outil: [84, 86, 18, 12, 96], ingenieur: [130, 98, 28, 56, 170], roue: [160, 24, 86, 74, 200], regulateur: [178, 98, 46, 36, 200], moteur: [232, 100, 46, 34, 254], levier: [290, 82, 22, 52, 302], tableau: [330, 58, 34, 44, 346], samia: [364, 98, 28, 56, 346] },
  };
  const sp = (place, key, n, o) => { const g = G[place][o.g || key]; return Object.assign({ id: key, n, x: g[0], y: g[1], w: g[2], h: g[3], at: [g[4], 150] }, o); };
  const sortie = (place, key, n, e, to, x, o) => sp(place, key, n, Object.assign({ exit: to + e, to: [x, 152] }, o));
  const retour = (place, e, n, look) => sortie(place, 'hall', n, e, 'hall', { cuisine: 113, chambre: 60, jardin: 450, machinerie: 520 }[place], { look });
  const sorties = (e, l) => [
    sortie('hall', 'escalier', 'escalier de la chambre 13', e, 'chambre', 36, { look: l[0] }), sortie('hall', 'cuisine', 'cuisine', e, 'cuisine', 36, { look: l[1] }),
    sortie('hall', 'jardin', "jardin d'hiver", e, 'jardin', 36, { look: l[2] }), sortie('hall', 'machinerie', 'machinerie', e, 'machinerie', 46, { look: l[3] })];
  const pret = (s) => s.f.regul && s.f.moteur && s.f.levier && s.f.horloge && s.f.sauve;

  /* ------------------------------------------------------------- Objets */
  const items = {
    sifflet: { n: 'sifflet de groom', look: "Mon sifflet de service. Madame Octavie m'interdit de siffler, mais elle m'oblige à le porter." },
    louche: { n: 'louche', look: "Une louche pleine de terre. Elle a eu une double carrière." },
    manivelle: { n: 'manivelle', look: "La manivelle du monte-plats. Elle sent la bisque." },
    loupe: { n: 'loupe', look: { anselme: "La loupe de monsieur Célestin. À travers, même mon pouce a l'air important.", mado: "Une belle loupe d'horloger. Si seulement elle faisait grossir les commissions.", fantome: "À travers, on ne me voit toujours pas. En plus grand." } },
    cletrain: { n: 'petite clé', look: "Une clé minuscule, pour remonter un jouet mécanique. Il manque le jouet." },
    train: { n: 'petit train', look: { anselme: "Un train mécanique. Il est à l'arrêt. Il faudrait le remonter.", mado: "Un train en tôle peinte, fait main. Il lui manque sa clé.", fantome: "« Pour Lucie », dit l'étiquette. Le paquet n'a jamais été ouvert." } },
    trainok: { n: 'train remonté', look: "Il vibre d'impatience. Il ferait le bonheur d'un enfant qui s'ennuie." },
    vin: { n: 'bouteille de vin rouge', look: { anselme: "Un très grand rouge. Je le tiens à deux mains. Ça ne me rassure pas.", mado: "Un 1921 ! Si on le boit, on finit dans le journal.", fantome: "Le rouge tache. C'est même sa principale qualité artistique." } },
    couverts: { n: 'fourchette et couteau', look: { anselme: "Une fourchette et un couteau en argent. J'ai promis de les rendre.", mado: "De l'argenterie. Longue, fine, et pas du tout en plastique.", fantome: "Une grande, une petite. Fines, pointues. On dirait des aiguilles." } },
    etoile: { n: "étoile d'engrenage", look: "Une roue en forme d'étoile, à huit branches. Il y a encore un peu de terre entre les dents." },
    aspirateur: { n: 'Cyclone 3000', fixed: ["Le Cyclone ? Il pèse onze kilos. Le monte-plats porterait plainte."], look: (s) => s.f.knowMoteur ? "Mon Cyclone 3000. À l'intérieur, il y a un moteur, un sac, et une courroie toute neuve." : "Mon Cyclone 3000. Il aspire tout, sauf la clientèle." },
    cire: { n: 'cire Glissor', look: { anselme: "« Glissor, le parquet qui vous emporte. » C'est une promesse ou une menace ?", mado: "« Glissor, le parquet qui vous emporte. » On a eu trois procès, mais ça brille.", fantome: "Je n'ai pas de pieds. Je ne risque rien." } },
    cube: { n: 'cube flash', look: { anselme: "Un petit cube en verre. On m'écrit : « Ça éblouit, mon petit, ferme les yeux ».", mado: "Un cube flash. Quatre éclairs, zéro talent.", fantome: "Un éclair en boîte. J'en ai reçu un vrai sur la tête, une fois." } },
    avocat: { n: 'avocat-crevettes', fixed: ["Des crevettes dans un monte-plats qui traverse cinquante ans ? Je ne ferais pas ça à mon pire client."], look: "Un demi-avocat, trois crevettes, de la sauce rose. Le grand luxe de 1976." },
    noyau: { n: "noyau d'avocat", look: { anselme: "Une grosse graine brune. Je n'ai jamais rien vu de pareil. Ça se plante, j'imagine ?", mado: "Un noyau d'avocat. En 1926, personne ici ne sait ce que c'est.", fantome: "Une graine. Donnez-lui cent ans et un pot, et on en reparle." } },
    tournevis: { n: 'tournevis', look: "Un tournevis. Avec ça, on répare tout ou on casse tout. Ça dépend du jour." },
    courroie: { n: 'courroie neuve', look: "La courroie de mon Cyclone. Il a donné son corps à la mécanique." },
    lettre: { n: 'lettre de Lucie', look: ["« À Lucie Brunoir, huit ans, de la part de Lucie Brunoir, cinquante-huit ans. »", "Le reste ne nous regarde pas."] },
    ours: { n: 'ours en peluche', look: "Un vieil ours borgne. Sur son collier, on lit : « Général Moustache »." },
    piedbiche: { n: 'pied-de-biche', look: "Un pied-de-biche oublié. Tant que Samia n'y pense pas, il est à moi." },
    ordre: { n: "ordre d'arrêt signé", look: "« Moi, Thierry Malbec, propriétaire, je demande l'arrêt du chantier. » Il a dessiné une locomotive à côté de sa signature." },
    antirouille: { n: 'peinture antirouille', look: { anselme: "« Garantie cent ans. » C'est long. C'est exactement ce qu'il nous faut.", mado: "De l'antirouille. Il vaut mieux prévenir que gratter.", fantome: "Pour empêcher de rouiller, il faut peindre avant. Longtemps avant." } },
  };

  const combine = {
    'cletrain+train': [drop('cletrain'), drop('train'), give('trainok'), sfx('gears'), "Trois tours de clé… et il ronronne."],
    'aspirateur+tournevis': (s) => !s.f.mpB ? "Le démonter maintenant ? J'en ai encore besoin pour ce monte-plats." : !s.f.knowMoteur ? "Démonter mon gagne-pain ? Il me faudrait une excellente raison."
      : [sfx('gears'), "Pardon, mon Cyclone. Tu as été le meilleur de la gamme.", drop('aspirateur'), drop('tournevis'), give('courroie'), sfx('ok'), "Et voilà une courroie toute neuve."],
    'loupe+ours': "Il me regarde aussi. En plus grand.",
    'cire+vin': "L'un sur le parquet, l'autre dans la main. Pas dans le même flacon.",
  };

  const fallback = {
    anselme: { look: ["C'est très bien. Tout est très bien, ici."], take: ["Je n'oserais pas.", "Un groom porte les bagages, pas le mobilier.", "On ne m'a pas dit que je pouvais."], use: ["Je risquerais de le casser. Je risque toujours de casser quelque chose.", "Il faudrait demander à Madame. Je préfère ne pas demander à Madame."], talk: ["J'ai salué. On ne m'a pas répondu. C'est mon public habituel."], with: ["Je ne crois pas que ce soit convenable.", "Avec tout mon respect, non.", "Je l'ai fait en pensée. Ça finissait mal."] },
    mado: { look: ["J'en ai vendu des pires."], take: ["Je vends, mon petit, je ne vole pas.", "Trop lourd, trop vissé ou trop moche.", "Ça n'entrera pas dans ma valise."], use: ["Aucun bouton. Comment veux-tu que ça se vende ?", "Je ne vois pas la notice."], talk: ["Même moi, je n'arrive à rien lui vendre."], with: ["Ça ne se vendra jamais ensemble.", "Mauvaise démonstration.", "Non. Et pourtant je suis optimiste de profession."] },
    fantome: { look: ["Ça a vieilli. Moi aussi, mais ça se voit moins."], take: ["Quelqu'un y pense encore. Je ne peux porter que ce qui est oublié.", "C'est scellé dans le mur. Donc c'est déjà un peu à moi.", "Je le traverse. C'est vexant pour nous deux."], use: ["J'ai soufflé dessus. Il fait plus froid, c'est tout.", "Rien. Il me manque des mains."], talk: ["Je lui ai dit « bouh ». Par politesse."], with: ["Non. Les choses mortes ne font pas toujours bon ménage.", "Ça ne prend pas.", "J'ai un mauvais pressentiment. J'en ai beaucoup, c'est le métier."] },
  };

  /* -------------------------------------------------------------- Lieux */
  const rooms = {
    cabine: { n: "L'ascenseur", an: '', w: 300, spots: [] },

    /* ---------------------------------------------------------- 1926 */
    hallA: {
      n: 'Le hall', an: '1926', w: 560, npcs: () => [['octavie', 200, 112]],
      spots: [...sorties('A', ["L'escalier. Quarante marches, deux valises, et jamais de pourboire à l'arrivée.", "La cuisine. Ça sent la bisque et les reproches.", "Le jardin d'hiver. La petite Lucie y cultive de la terre.", "La machinerie. Monsieur Célestin y habite presque."]),
        sp('hall', 'cles', 'tableau des clés', { look: "Vingt-six chambres, vingt-six clés. La 13 est toujours là : personne n'en veut." }),
        sp('hall', 'comptoir', 'registre', { look: "Le registre du 31 décembre 1926. Madame y note les arrivées, les départs et mes maladresses.", take: "Elle le relit tous les soirs. À voix haute." }),
        sp('hall', 'reception', 'Madame Octavie', { person: true, look: "Madame Octavie Brunoir, la directrice. Elle peut entendre un pli se former sur un drap.", talk: [{ talk: 'octavie' }], take: "Je n'ose même pas lui prendre du temps.",
          with: { sifflet: OC("Si j'entends ce sifflet, Anselme, je vous envoie compter la neige."), cire: OC("De la cire ? Enfin une initiative. La 13 en aurait bien besoin."), couverts: OC("Mon argenterie. J'ai dit un siècle, Anselme. Pas un jour de plus.") } }),
        sp('hall', 'horloge', 'grande horloge', { look: "Minuit pile. Elle s'est arrêtée en même temps que l'ascenseur." , use: "Elle marque minuit, et c'est ce qu'il nous faut. Je n'y touche pas." }),
        sp('hall', 'ascenseur', 'ascenseur', { look: "L'ascenseur de monsieur Célestin. Inauguré ce soir à minuit. Coincé ce soir à minuit.", use: 'CAGE', talk: 'CAGE' }),
        sp('hall', 'photo', (s) => s.f.photo ? 'photo encadrée' : 'clou', { look: (s) => s.f.photo ? "Ma photo, déjà encadrée ! Madame a trouvé que Lucie avait l'air sage dessus. C'est donc une photo rare." : "Un clou tout seul. Madame attend une belle photographie pour l'accrocher là." })],
    },
    cuisineA: {
      n: 'La cuisine', an: '1926', w: 420, npcs: () => [['gaspard', 216, 150]],
      spots: [retour('cuisine', 'A', 'hall', "Le hall. Il y fait plus froid, mais on y crie moins."),
        sp('cuisine', 'monteplats', 'monte-plats', { look: (s) => s.f.mpA ? "Le monte-plats. Il dessert la cave, les étages et, depuis ce soir, le vingt et unième siècle." : "Le monte-plats. Il est tout neuf, mais il lui manque sa manivelle. Le chef s'en sert pour remuer la bisque.",
          use: (s) => s.f.mp ? 'ENVOI' : s.f.mpA ? "Il tourne ! Mais personne ne répond, de l'autre côté." : "Sans manivelle, il ne monte rien du tout.",
          with: { manivelle: [sfx('gears'), "Voilà. Un tour, deux tours…", drop('manivelle'), set('mpA'), sfx('ok'), 'MP'], louche: "La louche n'entre pas dans le trou. J'ai honte d'avoir essayé." } }),
        sp('cuisine', 'fourneau', 'bisque', { look: "Une marmite de bisque pour soixante couverts. Elle fait des bulles inquiétantes.", use: "Le chef a dit : « On ne touche pas à la bisque. » Il l'a dit avec un couteau." }),
        sp('cuisine', 'cuisinier', 'chef Gaspard', { person: true, look: (s) => s.f.gotManivelle ? "Le chef Gaspard, réconcilié avec sa louche." : "Le chef Gaspard. Il remue sa bisque avec une manivelle, et personne n'ose lui dire.", talk: [{ talk: 'gaspard' }], take: "Il fait cent dix kilos, et il a un hachoir.",
          with: { louche: [GA("Ma louche ! Où était-elle ?"), "Dans un pot de fleurs, chef.", GA("Un peu de terre. Ça donnera du goût. Tiens, reprends ta manivelle, elle ne vaut rien pour les bisques."), drop('louche'), give('manivelle'), set('gotManivelle'), sfx('ok')],
            sifflet: GA("Siffle encore une fois près de mes soufflés, et je te glace."), noyau: GA("Qu'est-ce que c'est que cette graine ? Ça ne se mange pas. Ça se plante, ou ça se jette."), cube: GA("Un glaçon qui ne fond pas ? Sorcellerie.") } }),
        sp('cuisine', 'plat', 'dinde', { look: "La dinde du réveillon. Elle a l'air plus détendue que moi." }),
        sp('cuisine', 'bout', 'bouteille de vin', { if: (s) => !s.f.gotVin, look: "Un grand rouge, pour la chambre 13. Il n'y a personne dans la 13, mais le chef est optimiste.", take: [GA("C'est pour la 13 ! Monte-la, et ne la renverse pas. Je te connais."), set('gotVin'), give('vin'), "Oui, chef. Je ferai de mon mieux. C'est bien ce qui m'inquiète."] }),
        sp('cuisine', 'fond', 'argenterie', { if: (s) => !s.f.gotCouverts, look: "Des couverts en argent, longs et fins, avec les armes de l'hôtel.", take: (s) => s.f.autorise ? [set('gotCouverts'), give('couverts'), GA("Une fourchette, un couteau. Je veux les revoir."), "Vous les reverrez, chef. Enfin, quelqu'un les reverra."] : [set('knowArgent'), GA("Bas les pattes ! L'argenterie ne sort pas sans l'accord de Madame.")] }),
        sp('cuisine', 'affiche', 'menu du réveillon', { look: "« Bisque, dinde, soufflé. » Le soufflé a été rayé, puis réécrit, puis rayé." }),
        sp('cuisine', 'meuble', 'buffet', { look: "Un buffet en chêne. À l'intérieur, soixante assiettes. Hier, il y en avait soixante-quatre." })],
    },
    chambreA: {
      n: 'Chambre 13', an: '1926', w: 420,
      spots: [retour('chambre', 'A', 'hall', "L'escalier redescend. C'est son meilleur côté."),
        sp('chambre', 'lit', 'lit', { look: "Un lit fait au carré. Personne n'y a jamais dormi. La 13 fait peur aux clients.", use: "Un groom ne se couche pas. Il s'éteint debout." }),
        sp('chambre', 'chevet', 'table de nuit', { look: "Une bougie, une cloche, et un mot : « En cas de malheur, sonnez ». C'est mal parti." }),
        sp('chambre', 'mur', (s) => s.f.tache ? 'tache de vin' : 'mur blanc', { look: (s) => s.f.tache ? "Mon Dieu. On dirait un cheval qui réfléchit." : "Un mur fraîchement repeint. Très blanc. Une seule goutte, et on ne verrait plus qu'elle.",
          use: "J'y ai posé le doigt une fois. J'ai repeint toute la nuit.",
          with: { vin: (s) => s.f.cire ? ["Je traverse juste la pièce, bien droit, avec la bouteille, et…", { fx: 'glisse' }, sfx('slip'), wait(500), "OH NON OH NON OH NON", sfx('splash'), { fx: 'vin' }, set('tache'), drop('vin'), wait(500), "Je suis navré. Je suis profondément, sincèrement navré.",
            M("C'est magnifique, mon petit. Ne nettoie surtout rien."), { peek: 'chambreB', x: 240, y: 66, t: "1976. La tache est toujours là. Elle a même un public." }]
            : ["Renverser du vin sur un mur tout blanc ? Exprès ? Ma mère me renierait.", "Il faudrait que ce soit un accident. Un accident très réussi."],
            '*': "Je préfère ne rien approcher de ce mur." } }),
        sp('chambre', 'parquet', 'parquet', { if: (s) => !s.f.cire, look: "Un parquet honnête, un peu terne. On n'y glisse pas du tout.", with: { cire: [sfx('wipe'), "Un peu de Glissor ici, un peu là… Madame dit toujours que rien ne brille assez.", set('cire'), drop('cire'), sfx('ok'), "On se voit dedans. On ne tient plus debout, mais on se voit dedans."], vin: "Sur le parquet, ça se nettoie. Ce ne serait qu'une tache ordinaire." } }),
        sp('chambre', 'fenetre', 'fenêtre', { look: "La neige monte déjà jusqu'au rebord. L'hôtel est coupé du monde. Le monde ne s'en est pas aperçu." }),
        sp('chambre', 'armoire', 'armoire', { look: "Une grosse armoire. Derrière, il y a un trou de souris assez grand pour un petit animal. Ou un petit ours.", use: "Elle est vide, à part un cintre qui se balance. Je n'ai rien touché, je le jure." })],
    },
    jardinA: {
      n: "Le jardin d'hiver", an: '1926', w: 420, npcs: () => [['lucie', 264, 152]],
      spots: [retour('jardin', 'A', 'hall', "Le hall, et Madame Octavie au bout."),
        sp('jardin', 'verriere', 'verrière', { look: "De la neige au-dessus, des palmiers en dessous. Les palmiers font comme si de rien n'était." }),
        sp('jardin', 'bassin', 'bassin', { look: "Trois poissons rouges. Ils ont chacun une chambre à l'année." }),
        sp('jardin', 'pot', 'grand pot', { look: (s) => s.f.arbre ? "J'ai planté la graine. Rien ne sort. C'est peut-être un peu tôt." : s.f.etes ? "Le pot est vide, avec un beau trou au milieu. Il attend une graine." : "Un grand pot plein de terre. Lucie monte la garde devant, et elle ne plaisante pas.",
          take: (s) => s.f.etes ? null : 'POT', use: (s) => s.f.etes ? "La terre est meuble. On pourrait y planter quelque chose." : 'POT',
          with: { noyau: (s) => !s.f.etes ? LU("Mon pot est déjà occupé ! Va planter ailleurs !") : [sfx('wipe'), "Un trou, une graine, un peu de terre. Bonne chance, mademoiselle la graine.", drop('noyau'), LU("Je l'arroserai tous les jours ! Même quand je serai vieille !"), { peek: 'jardinB', x: 209, y: 70, set: 'arbre', t: "1976. Un avocatier. À mille huit cents mètres d'altitude." }, { peek: 'jardinC', x: 209, y: 50, t: "2026. Il a crevé la verrière. Personne n'a osé le contrarier." }, sfx('ok')],
            louche: LU("Non ! Tu ne creuses pas !"), '*': (s) => s.f.etes ? null : LU("On ne met rien dans mon pot.") } }),
        sp('jardin', 'enfant', 'Lucie', { person: true, look: (s) => s.f.etes ? "Lucie. Elle a rangé la lettre dans sa poche, et elle vérifie toutes les minutes qu'elle y est encore." : "Lucie Brunoir, huit ans, la fille de Madame. Elle a de la terre jusqu'aux coudes et un secret jusqu'aux yeux.", talk: [{ talk: 'lucie' }], take: "Elle mord. C'est noté au registre.",
          with: { sifflet: (s) => [LU("Un vrai sifflet de groom ?!"), "Je vous l'échange contre la louche du chef, mademoiselle.", LU("D'accord ! De toute façon, j'ai fini de creuser."), drop('sifflet'), give('louche'), set('gotLouche'), sfx('ok'), sfx('whistle'), "Madame va m'envoyer compter la neige."],
            lettre: 'LETTRE', ours: LU("Général Moustache ! Mais… il est tombé derrière l'armoire ce matin ! Et pourquoi il est si vieux ? Garde-le, il me fait peur."), etoile: LU("Tu vas la remettre ? Alors dépêche-toi, avant que je change d'avis."),
            train: LU("Il est beau ! Mais il est tout abîmé. On dirait qu'il a cent ans."), trainok: LU("Il est beau ! Mais il est tout abîmé. On dirait qu'il a cent ans."), noyau: LU("C'est un œuf de dinosaure ? Faut le planter !") } }),
        sp('jardin', 'coin', 'appareil photo', { look: (s) => s.f.photo ? "L'appareil fume encore un peu. La photo est réussie, à part mon pouce." : "L'appareil du photographe, sur son trépied, pointé vers Lucie et son pot. Il manque le magnésium pour le flash.", use: (s) => s.f.photo ? "Une photo suffit. Lucie ne resterait pas sage deux fois." : "Il fait trop sombre. Sans éclair, on ne verrait rien.",
          with: { cube: (s) => [LU("Tu fais quoi ?"), "Un portrait, mademoiselle. Pour votre mère. Ne bougez plus…", { fx: 'flash' }, sfx('flash'), drop('cube'), wait(500), LU("J'AI VU DES POISSONS VERTS !"), "La plaque est impressionnée. Moi aussi.", { peek: 'hallB', x: 400, y: 62, set: 'photo', t: "1976. Une photo est apparue au mur du hall." }] } })],
    },
    machinerieA: {
      n: 'La machinerie', an: '1926', w: 420, npcs: () => [['celestin', 144, 152]],
      enter: (s) => s.f.vuCel ? null : [set('vuCel'), CE("N'entrez pas ! Ou entrez, ça n'a plus d'importance. Mon chef-d'œuvre est fichu.")],
      spots: [retour('machinerie', 'A', 'hall', "Le hall est en haut. Les reproches aussi."),
        sp('machinerie', 'etabli', 'établi', { look: "Des ressorts, des plans, et onze tasses de café. La douzième est dans la main de monsieur Célestin." }),
        sp('machinerie', 'outil', 'loupe', { if: (s) => !s.f.gotLoupe, look: "Une loupe d'horloger. Pour voir ce qu'on préfère ignorer.", take: [CE("Prenez-la. Moi, je n'ose plus rien regarder de près."), set('gotLoupe'), give('loupe')] }),
        sp('machinerie', 'ingenieur', 'Célestin', { person: true, look: "Célestin Valbrun, l'inventeur. Il a une petite clé autour du cou, et des cernes jusqu'aux genoux.", talk: [{ talk: 'celestin' }], take: "Il est déjà très abattu.",
          with: { etoile: CE("L'ÉTOILE ! Vite, dans le régulateur, sous la grande roue !"), antirouille: CE("De la peinture garantie cent ans ? Je ne demande pas d'où ça vient. Le levier est là."), train: CE("Mon petit train ! Je l'avais fabriqué pour Lucie. Je l'ai égaré avant de le lui offrir. Il lui faut sa clé."), loupe: CE("Gardez-la. Je vois déjà trop bien.") } }),
        sp('machinerie', 'roue', 'grande roue', { look: "Une roue en bronze, haute comme deux grooms. Elle devrait tourner. Elle réfléchit." }),
        sp('machinerie', 'regulateur', 'régulateur', { look: (s) => s.f.regul ? "L'étoile est à sa place. Elle frémit." : "Le cœur de la machine. Il y a un trou en forme d'étoile à huit branches.", use: (s) => s.f.regul ? "Je n'y touche plus. C'est mon meilleur réglage." : "Il manque une pièce en forme d'étoile.",
          with: { etoile: [sfx('key'), "Elle entre toute seule. Comme si elle rentrait chez elle.", set('regul'), drop('etoile'), sfx('gears'), CE("Écoutez ! Le cœur bat ! Il ne manque plus que les deux autres époques !")] } }),
        sp('machinerie', 'moteur', 'emplacement vide', { look: "Un socle vide. Monsieur Célestin y prévoit un moteur électrique, « quand l'électricité sera moins capricieuse »." }),
        sp('machinerie', 'levier', 'levier', { look: (s) => s.f.levier ? "Le levier, en rouge vif. Garanti cent ans. J'ai aussi peint un peu ma manche." : "Le levier de départ. Du fer tout neuf. Dans cent ans, je n'ose pas imaginer.",
          use: (s) => pret(s) ? "Tout est prêt de mon côté. Mais c'est en 2026 que ça coince encore. Au fantôme de tirer." : "Rien ne bouge. Il manque encore des choses, ici ou plus tard.",
          with: { antirouille: [sfx('wipe'), "Deux couches bien régulières. Et une troisième sur mon gant.", drop('antirouille'), set('levier'), CE("Du rouge ? C'est audacieux."), { peek: 'machinerieC', x: 301, y: 100, t: "2026. Cent ans plus tard, pas un grain de rouille." }, sfx('ok')] } }),
        sp('machinerie', 'tableau', 'plans', { look: "« Ascenseur Valbrun. Il ne monte pas aux étages, il monte aux années. » Je croyais que c'était de la poésie." })],
    },

    /* ---------------------------------------------------------- 1976 */
    hallB: {
      n: 'Le hall', an: '1976', w: 560, npcs: () => [['lucie76', 200, 112]],
      spots: [...sorties('B', ["L'escalier. La moquette monte même sur les murs.", "La cuisine. Ça sent le micro-ondes.", "Le jardin d'hiver. Il y a un gamin qui s'ennuie dedans.", "La machinerie. « Défense d'entrer ». Donc j'entre."]),
        sp('hall', 'cles', 'tableau des clés', { look: "Vingt-six clés avec de gros porte-clés en plastique orange. Le progrès." }),
        sp('hall', 'comptoir', 'comptoir', { look: "Du formica imitation bois, posé sur du vrai bois. Il fallait oser." }),
        sp('hall', 'reception', 'Lucie Brunoir', { person: true, look: (s) => s.f.etes ? "Lucie Brunoir, cinquante-huit ans. Elle sourit comme quelqu'un qui a de vieilles vacances en tête." : "Lucie Brunoir, la patronne. Elle a cinquante-huit ans et un regret qui prend toute la place.", talk: [{ talk: 'lucie76' }], take: "Elle fait partie des murs. Elle le dit elle-même.",
          with: { ours: 'OURS', aspirateur: LV("Un aspirateur ? Madame, ici, la poussière est classée."), cire: LV("Pas de cire ! Un groom s'est envolé, autrefois."), lettre: LV("Elle n'est pas pour moi. Enfin, si, mais pour moi avant."), loupe: LV("C'était à Célestin… Où avez-vous trouvé ça ?"), train: LV("Un train Valbrun ? Je n'ai plus l'âge. Mais je connais un petit garçon qui s'ennuie.") } }),
        sp('hall', 'horloge', 'grande horloge', { look: "Arrêtée à minuit depuis 1926. On a posé une plante verte dessus. En plastique.", use: "Elle est à minuit, elle est très bien." }),
        sp('hall', 'ascenseur', 'ascenseur', { look: "« Hors service ». L'écriteau a cinquante ans. Ça, c'est de la qualité.", use: 'CAGE', talk: 'CAGE' }),
        sp('hall', 'photo', (s) => s.f.photo ? 'photo de 1926' : 'clou', { look: (s) => !s.f.photo ? "Un clou, et rien dessus. Il attend quelque chose depuis longtemps." : s.f.etes ? "Tout un mur de photos : Lucie et Célestin, été après été. Le passé a bien travaillé." : s.f.vuEtoile ? "La petite Lucie et son pot. Et l'étoile, plantée dans la terre." : ["« Lucie, huit ans, 31 décembre 1926. » Elle pose devant un grand pot.", "Quelque chose brille dans la terre. C'est minuscule. Il me faudrait de quoi l'agrandir."],
          with: { loupe: (s) => !s.f.photo ? "Regarder un clou à la loupe ? C'est un clou." : s.f.vuEtoile ? "J'ai déjà vu l'essentiel." : [{ fx: 'loupe' }, "Voyons, voyons… La terre, le pot, et là…", wait(400), "Une étoile en métal, à huit branches ! Plantée dans le pot, comme une fleur !", set('vuEtoile'), sfx('ok'), A("L'étoile de monsieur Célestin ? C'est mademoiselle Lucie qui l'a ?!")], '*': null } }),
        sp('hall', 'tele', 'télévision', { look: "Le grand show du réveillon. Des paillettes, des danseurs, et un chanteur qui a oublié de fermer sa chemise.", use: "J'ai changé de chaîne. Il n'y en a que trois. C'est la même émission." })],
    },
    cuisineB: {
      n: 'La cuisine', an: '1976', w: 420, npcs: () => [['josiane', 216, 150]],
      spots: [retour('cuisine', 'B', 'hall', "Le hall, sa moquette, ses mystères."),
        sp('cuisine', 'monteplats', 'monte-plats', { look: (s) => s.f.mpB ? "Le monte-plats, propre comme un sou neuf. Une démonstration parfaite, et personne pour applaudir." : "Le vieux monte-plats, bouché par cinquante ans de poussière. C'est mon jour de chance : j'en vends le remède.",
          use: (s) => s.f.mp ? 'ENVOI' : s.f.mpB ? "Il marche. Reste à trouver quelqu'un au bout." : "Bouché. Il faut aspirer tout ça.",
          with: { aspirateur: (s) => s.f.mpB ? "C'est déjà impeccable." : !s.f.prise ? [set('knowPrise'), "Il me faut une prise, et la seule de la cuisine est occupée par le congélateur."] : [sfx('vacuum'), "Mesdames et messieurs, le Cyclone 3000 !", { fx: 'poussiere' }, wait(900), set('mpB'), sfx('ok'), "Cinquante ans de poussière. Et un bouton de manchette.", 'MP'] } }),
        sp('cuisine', 'prise', 'prise', { look: (s) => s.f.prise ? "Libre. Pour l'instant." : "La seule prise de la cuisine. Le congélateur est branché dessus.", use: (s) => s.f.prise ? "Elle attend mon Cyclone." : [set('knowPrise'), JO("Touchez pas à ça ! J'ai quarante cordons-bleus qui comptent sur moi !")], take: "Je préfère demander d'abord. C'est plus vendeur." }),
        sp('cuisine', 'fourneau', 'plaques électriques', { look: "Des plaques électriques, une cocotte-minute, et un ouvre-boîtes très fatigué." }),
        sp('cuisine', 'cuisinier', 'Josiane', { person: true, look: "Josiane, la cuisinière. Elle parle à son congélateur, et il lui répond en ronronnant.", talk: [{ talk: 'josiane' }], take: "Elle a une poigne de déménageur.",
          with: { aspirateur: JO("Il est beau. Mais est-ce qu'il congèle ?"), couverts: JO("De l'argenterie ? Ici, on est passés au plastique. C'est plus moderne."), vin: JO("Oh, vous, vous savez parler aux dames.") } }),
        sp('cuisine', 'plat', 'avocat-crevettes', { if: (s) => !s.f.gotAvocat, look: "Un avocat-crevettes. L'avocat, ici, c'est tout nouveau. Personne ne sait quoi faire du noyau.", take: [JO("C'est pour le monsieur de la 13. Montez-lui, tiens, moi il me fait peur."), set('gotAvocat'), give('avocat')] }),
        sp('cuisine', 'plan', 'plan de travail', { look: "Du formica orange. On pourrait opérer dessus, si on aimait la couleur." }),
        sp('cuisine', 'affiche', 'affiche', { look: [set('knowAffiche'), "« Concours de la cuisine la plus moderne de Savoie, 1976. » Elle a entouré la date en rouge, trois fois."] }),
        sp('cuisine', 'meuble', 'congélateur', { look: "Un congélateur géant, avec un napperon dessus et un portrait de lui-même. C'est la vraie patronne, ici." })],
    },
    chambreB: {
      n: 'Chambre 13', an: '1976', w: 420, npcs: () => [['pommeroy', 316, 152]],
      enter: (s) => s.f.vuPom ? null : [set('vuPom'), PO("Room service ? Non ? Alors qui êtes-vous, et pourquoi si tard, et pourquoi si orange ?")],
      spots: [retour('chambre', 'B', 'hall', "L'escalier. En descendant, la moquette fait des vagues."),
        sp('chambre', 'lit', 'lit', { look: "Un lit rond. Impossible de trouver le côté où on met les pieds." }),
        sp('chambre', 'revue', 'revue', { look: [set('knowRevue'), "« L'Abstrait Magazine. Ce mois-ci : Ignace Bolduc, le génie de la tache. »", "Il y a une photo d'un mur sale. Estimation : deux cent mille francs."], take: PO("Ma revue ! On ne plie pas Bolduc, madame !") }),
        sp('chambre', 'chevet', 'cube flash', { if: (s) => !s.f.gotCube, look: "Un cube flash neuf, à côté de son appareil photo.", take: [PO("Prenez-le, je n'ai plus de pellicule. J'ai tout gaspillé sur un fromage."), set('gotCube'), give('cube')] }),
        sp('chambre', 'mur', (s) => s.f.oeuvre ? 'œuvre de Bolduc' : s.f.tache ? 'tache' : 'papier peint', { look: (s) => s.f.oeuvre ? "« Sans titre, vin sur mur. » Il y a déjà une corde devant." : s.f.tache ? "Une énorme tache de vin. On dirait un cheval qui réfléchit. Ou une fortune qui s'ignore." : "Du papier peint à ronds. Si on le fixe, il vous fixe aussi.",
          with: { aspirateur: (s) => s.f.tache ? "Nettoyer ça ? Jamais. J'ai l'œil, et cet œil voit des zéros." : null } }),
        sp('chambre', 'fenetre', 'fenêtre', { look: "Il neige comme en 1926, paraît-il. La route est coupée. Aucun client ne m'échappera." }),
        sp('chambre', 'critique', 'M. Pommeroy', { person: true, look: (s) => s.f.oeuvre ? "Il écrit, il rature, il pleure un peu. Un critique heureux, c'est bouleversant." : "Hector Pommeroy, critique d'art et de gastronomie. Il fait la même tête pour les deux.", talk: [{ talk: 'pommeroy' }], take: "Il est très attaché à son fauteuil.",
          with: { avocat: [PO("Ah, l'entrée ! Une heure d'attente. Voyons."), wait(400), PO("Rose. Froid. Audacieux. Deux étoiles."), drop('avocat'), give('noyau'), sfx('ok'), PO("Et débarrassez-moi de ce noyau, voulez-vous."), F("Gardez-le ! En cent ans, un noyau, ça peut devenir quelqu'un.")],
            noyau: PO("Non merci, j'ai fini."), vin: PO("Un 1921 ! Le même que sur ce… enfin, le même rouge que dans mes rêves."), cire: PO("Vous voulez ma mort, madame ?") } }),
        sp('chambre', 'armoire', 'armoire', { look: "Une armoire lourde comme un lundi. On entend du vide, derrière.", use: "Je n'arrive pas à la bouger. Et je porte onze kilos d'aspirateur toute la journée." })],
    },
    jardinB: {
      n: "Le jardin d'hiver", an: '1976', w: 420, npcs: (s) => [['thierry', 264, 152, { train: !!s.f.train }]],
      spots: [retour('jardin', 'B', 'hall', "Le hall. On entend la télévision d'ici."),
        sp('jardin', 'verriere', 'verrière', { look: "Du verre, de la buée, et un autocollant « Non au tunnel »." }),
        sp('jardin', 'bassin', 'bassin', { look: "Un bassin en forme de haricot. Avec un canard en plastique, qui me juge." }),
        sp('jardin', 'pot', (s) => s.f.arbre ? 'avocatier' : 'grand pot', { look: (s) => s.f.arbre ? "Un avocatier de cinquante ans, en pleine montagne. Lucie l'arrose tous les jours. Elle a tenu promesse." : "Un grand pot, avec une plante en plastique. Même elle a l'air d'avoir soif." }),
        sp('jardin', 'enfant', 'Thierry', { person: true, look: (s) => s.f.train ? "Thierry fait rouler son train. Il fait « tchou » tout bas, pour que personne ne devine qu'il est content." : "Un petit garçon de huit ans. Il construit des tours en cartes, et il souffle dessus.", talk: [{ talk: 'thierry' }], take: "Il n'est pas à vendre. Et je n'achèterais pas.",
          with: { train: TH("Il marche pas, ton train. Rien ne marche, ici."), trainok: [M("Tiens, mon petit. C'est un vrai Valbrun, fait main."), TH("Pour moi ? Pour de vrai ? Personne m'offre jamais rien, ici."), drop('trainok'), set('trainB'), sfx('train'), wait(600), TH("TCHOU ! C'est le plus bel hôtel du monde !"), { peek: 'hallC', x: 398, y: 110, set: 'train', t: "2026. Quelqu'un, dans le hall, vient de changer de tête." }, sfx('ok')],
            ours: TH("J'ai passé l'âge des ours. Enfin… je peux le toucher ?"), aspirateur: TH("Ça détruit, ça ? Non ? Alors ça m'intéresse pas."), cube: TH("Ça explose ?") } }),
        sp('jardin', 'coin', 'fauteuil en rotin', { look: "Un fauteuil en rotin, large comme un paon. On s'y assoit seul et on en ressort en gourou." })],
    },
    machinerieB: {
      n: 'La machinerie', an: '1976', w: 420,
      spots: [retour('machinerie', 'B', 'hall', "Le hall. Moins de graisse, plus d'orange."),
        sp('machinerie', 'etabli', 'établi', { look: "L'établi de Célestin. Personne n'a osé ranger. Ou personne n'est descendu." }),
        sp('machinerie', 'outil', 'tournevis', { if: (s) => !s.f.gotTournevis, look: "Un tournevis abandonné par le dernier réparateur. Il est parti en courant, dit-on.", take: [set('gotTournevis'), give('tournevis'), "Je le prends. Une femme avec un tournevis, on l'écoute."] }),
        sp('machinerie', 'roue', 'grande roue', { look: "Elle est superbe. Je pourrais la vendre comme table basse." }),
        sp('machinerie', 'regulateur', 'régulateur', { look: (s) => s.f.regul ? "Il y a une étoile dedans. Elle brille encore, cinquante ans après." : "Un trou en forme d'étoile. Vide depuis 1926." }),
        sp('machinerie', 'moteur', 'moteur électrique', { look: (s) => s.f.moteur ? "Il ronronne, avec un petit accent d'aspirateur." : [set('knowMoteur'), "Un moteur installé en 1960. La courroie a claqué. Il en faudrait une neuve, de cette taille-là.", "De la taille… d'une courroie de Cyclone 3000. Oh non."], use: (s) => s.f.moteur ? "Il tourne déjà." : [set('knowMoteur'), "Pas de courroie, pas de moteur. Et la bonne taille, je sais où elle est."],
          with: { courroie: [sfx('gears'), "Elle va parfaitement. Si ça, ce n'est pas un argument de vente…", set('moteur'), drop('courroie'), sfx('vacuum'), wait(400), F("Oh ! J'ai senti un courant. Là, dans le plancher. C'est chaud.")], aspirateur: [set('knowMoteur'), "Le Cyclone entier ne rentre pas. Mais une pièce, une seule… Il me faudrait un tournevis."] } }),
        sp('machinerie', 'levier', 'levier', { look: (s) => s.f.levier ? "Un levier rouge impeccable. Qui repeint un levier dans une cave ?" : "Un levier un peu piqué de rouille. Ça ne va pas s'arranger.", use: (s) => pret(s) ? "Prêt en 1976 ! C'est au fantôme de tirer le premier." : "Il bouge, mais dans le vide. Il manque encore des choses." }),
        sp('machinerie', 'tableau', 'tableau électrique', { look: "Des fusibles en porcelaine et un mot : « Si ça grésille, sortez »." })],
    },

    /* ---------------------------------------------------------- 2026 */
    hallC: {
      n: 'Le hall', an: '2026', w: 560, npcs: (s) => [['thierry26', 398, 152, { train: !!s.f.train }]],
      spots: [...sorties('C', ["L'escalier. Il manque des marches, mais je ne marche pas.", "La cuisine. Quelqu'un y a rangé de la dynamite. Ça me donne des aigreurs.", "Le jardin d'hiver. J'y ai mal aux carreaux.", "La machinerie. C'est là que je me sens le plus… moi. Allez savoir."]),
        sp('hall', 'cles', 'tableau des clés', { look: "Il ne reste que la clé 13. Je connais chaque client de chaque chambre. Leurs ronflements surtout." }),
        sp('hall', 'comptoir', 'plaque', { look: [set('indice1'), "« Hôtel des Trois Minuits, ouvert en 1901. »", "Tiens, comme moi. Je suis né en 1901, je crois. Sans mère. Avec un architecte."] }),
        sp('hall', 'horloge', (s) => s.f.horloge ? 'horloge' : 'horloge sans aiguilles', { look: (s) => s.f.horloge ? "Minuit, fourchette sur couteau. C'est à la fois l'heure et le couvert." : "On a volé ses aiguilles. Une horloge sans aiguilles, c'est une assiette.",
          with: { couverts: (s) => [sfx('key'), "La fourchette pour les heures, le couteau pour les minutes. Tous les deux vers le haut…", set('horloge'), drop('couverts'), sfx('gong'), "Minuit pile. J'ai senti ça dans toute la façade."] }, use: (s) => s.f.horloge ? "Elle est à minuit. N'y touchons plus." : "Rien à tourner. Il lui faut deux choses longues et fines." }),
        sp('hall', 'ascenseur', 'ascenseur', { look: "La cabine est là, coincée entre deux étages et trois époques. Elle n'a jamais su choisir.", use: 'CAGE', talk: 'CAGE' }),
        sp('hall', 'photo', (s) => s.f.photo ? 'photos anciennes' : 'clou rouillé', { look: (s) => !s.f.photo ? "Un clou. Je le sens. C'est comme une écharde." : s.f.etes ? "Lucie, Célestin, et cinquante étés. Je me souviens de chacun. Ils claquaient mes portes en riant." : "La petite Lucie, en 1926. Elle courait dans mes couloirs. Enfin… dans les couloirs." }),
        sp('hall', 'thierry', 'Thierry Malbec', { person: true, look: (s) => s.f.train ? "Thierry Malbec, casquette de chef de gare sur la tête. Il regarde les murs comme de vieux amis." : "Thierry Malbec, promoteur. Il a acheté l'hôtel pour le raser. Il tient un casque et une rancune.", talk: [{ talk: 'thierry26' }], take: "Il est bien trop présent.",
          with: { train: TV("Un train Valbrun… J'en ai rêvé, enfant."), ours: TV("Pourquoi y a-t-il un ours qui flotte ?"), '*': (s) => s.f.train ? null : TV("Je ne vois rien flotter. C'est le stress.") } })],
    },
    cuisineC: {
      n: 'La cuisine', an: '2026', w: 420, npcs: (s) => (s.f.plombs ? [] : [['samia', 142, 152]]),
      spots: [retour('cuisine', 'C', 'hall', "Le hall. Il y fait un degré de plus. Moins douze."),
        sp('cuisine', 'monteplats', 'monte-plats', { look: (s) => s.f.mpC ? "Le monte-plats, libéré. Je respire mieux, c'est étrange." : "Le monte-plats, cloué sous trois planches. J'ai l'impression d'avoir la gorge nouée.",
          use: (s) => s.f.mp ? 'ENVOI' : s.f.mpC ? "Il est ouvert. Il ne manque plus que les autres." : "Les planches tiennent bon. Il faudrait un outil, et des bras.", take: "Je peux porter ce qui est oublié. Les planches, elles, sont clouées.",
          with: { piedbiche: [sfx('crack'), "Crac. Aïe. Crac. Aïe. Pourquoi est-ce que ça me fait mal ?", set('mpC'), drop('piedbiche'), sfx('ok'), 'MP'] } }),
        sp('cuisine', 'samia', 'Samia', { person: true, if: (s) => !s.f.plombs, look: "Samia, artificière. Elle démolit des bâtiments avec beaucoup de délicatesse.", talk: [{ talk: 'samia' }], take: "Elle est bien vivante. Ça se manipule mal." }),
        sp('cuisine', 'prise', 'pied-de-biche', { if: (s) => !s.f.gotBiche, look: (s) => s.f.plombs ? "Le pied-de-biche de Samia. Elle l'a oublié. Donc il est à moi." : "Le pied-de-biche de Samia. Elle y pense encore, je le sens d'ici.",
          take: (s) => s.f.plombs ? [set('gotBiche'), give('piedbiche'), "Oublié, donc transportable. C'est toute ma vie, ça."] : [set('knowOubli'), "Mes doigts passent au travers. Je ne peux porter que ce qui est oublié, et Samia ne le quitte pas des yeux.", "Il faudrait qu'elle ait une raison de partir en vitesse."] }),
        sp('cuisine', 'fourneau', 'dynamite', { look: "Vingt caisses de dynamite. « Mise à feu à l'aube ». Je digère très mal cette idée.", take: "Samia y pense très, très fort. Et elle a raison." }),
        sp('cuisine', 'plan', 'plan de travail', { look: "Du chêne, sous du formica, sous de la poussière. Je suis fait pareil." }),
        sp('cuisine', 'fond', 'tiroirs', { look: (s) => s.f.horloge ? "Les tiroirs sont vides. L'argenterie, elle, a trouvé un emploi." : "Les tiroirs à couverts, vides. Les pillards ont tout pris, même le tire-bouchon." }),
        sp('cuisine', 'affiche', 'affiche déchirée', { look: "« …la plus moderne de Savoie, 1976. » Elle a gagné, vous savez. Josiane a pleuré dans mes rideaux." }),
        sp('cuisine', 'meuble', 'éboulis', { look: "Un bout de plafond est tombé là. J'ai eu une migraine terrible, ce jour-là." })],
    },
    chambreC: {
      n: 'Chambre 13', an: '2026', w: 420,
      spots: [retour('chambre', 'C', 'hall', "L'escalier. Chaque marche a son grincement. Je les fais tous de mémoire."),
        sp('chambre', 'lit', 'sommier', { look: "Un sommier sans matelas. J'ai bercé tellement de monde, ici." }),
        sp('chambre', 'chevet', 'téléphone', { look: "Un vieux téléphone à cadran. Il sonne parfois. C'est moi qui réponds." }),
        sp('chambre', 'mur', (s) => s.f.oeuvre ? 'œuvre classée' : 'mur', { look: (s) => s.f.oeuvre ? "« Ignace Bolduc (attribué à), vin sur mur, 1926. Œuvre classée. » On ne touche plus à ce mur. Quel soulagement." : s.f.tache ? "Une vieille tache, presque effacée. Personne n'a su la regarder à temps." : "Trois couches de papier peint. C'est comme les cernes d'un arbre.",
          take: [set('indice2'), "Si je touche ce mur… Hi hi. Ça chatouille. C'est curieux, c'est moi que ça chatouille."], use: [set('indice2'), "J'y passe la main. Hi hi ! Ça chatouille. Moi, pas le mur. Bizarre."] }),
        sp('chambre', 'fenetre', 'fenêtre cassée', { look: "Un carreau manque. Quand il neige, j'ai froid à la tête. Quand il vente, je siffle." }),
        sp('chambre', 'armoire', (s) => s.f.gotOurs ? 'mur creux' : 'mur creux', { look: (s) => s.f.gotOurs ? "Un creux dans le mur. Il me semble que je respire mieux, depuis." : "L'armoire est tombée. Derrière, le mur est creux. Il y a quelque chose là-dedans depuis cent ans. Je l'ai toujours senti.",
          take: 'CREUX', use: 'CREUX' })],
    },
    jardinC: {
      n: "Le jardin d'hiver", an: '2026', w: 420,
      spots: [retour('jardin', 'C', 'hall', "Le hall, ou ce qu'il en reste."),
        sp('jardin', 'verriere', 'verrière brisée', { look: (s) => s.f.arbre ? "L'arbre est sorti par là. Je lui ai laissé la place. On se rend service." : "Il neige à l'intérieur. J'ai mal aux carreaux." }),
        sp('jardin', 'bassin', 'bassin gelé', { look: "Le bassin est gelé. Il reste un canard en plastique, pris dans la glace. Il me juge toujours." }),
        sp('jardin', 'pot', (s) => s.f.arbre ? 'avocatier centenaire' : 'grand pot', { look: (s) => s.f.arbre ? "Un avocatier de cent ans, en altitude, sous la neige. Les botanistes viennent de loin pour ne pas comprendre." : "Un pot fendu, avec une tige en plastique. Il n'a jamais rien porté de vivant." }),
        sp('jardin', 'coin', (s) => s.f.gotTrain ? 'gravats' : 'paquet sous les gravats', { look: (s) => s.f.gotTrain ? "Des gravats. Mes gravats, j'ai envie de dire." : "Un paquet cadeau, sous les gravats. Le ruban est intact. Personne ne l'a jamais ouvert.",
          take: (s) => s.f.gotTrain ? null : [set('gotTrain'), give('train'), "Oublié depuis un siècle. Il ne pèse presque rien.", "C'est un petit train, avec une étiquette : « Pour Lucie. C. Valbrun ». Il manque la clé."] })],
    },
    machinerieC: {
      n: 'La machinerie', an: '2026', w: 420, npcs: (s) => (s.f.plombs ? [['samia', 378, 152]] : []),
      spots: [retour('machinerie', 'C', 'hall', "Le hall. En haut. J'y suis aussi, en un sens."),
        sp('machinerie', 'etabli', 'établi', { look: "Onze tasses, cent ans de poussière. Célestin disait bonsoir à la machine. Je répondais toujours." }),
        sp('machinerie', 'roue', 'grande roue', { look: [set('indice3'), "Quand elle tournait, je me sentais léger. Depuis qu'elle est arrêtée, je suis… comme ça."] }),
        sp('machinerie', 'regulateur', 'régulateur', { look: (s) => s.f.regul ? "L'étoile est là. Elle a attendu cent ans sans se plaindre." : "Un trou en forme d'étoile. C'est là que j'ai mal, le plus souvent." }),
        sp('machinerie', 'moteur', 'vieux moteur', { look: (s) => s.f.moteur ? "Il tourne tout doucement. Il aspire un peu, aussi." : "Un moteur mort. Sa courroie a claqué bien avant que je sois triste." }),
        sp('machinerie', 'levier', (s) => s.f.levier ? 'levier rouge' : 'levier rouillé', { look: (s) => s.f.levier ? "Rouge vif, après cent ans. Anselme a mis trois couches." : [set('knowLevier'), "Rouillé, soudé, mort. Cent ans d'humidité. C'est en 1926 qu'il aurait fallu s'en occuper."],
          use: 'LEVIER', with: { antirouille: [set('knowLevier'), "Peindre par-dessus la rouille ? Trop tard. Il aurait fallu le faire il y a cent ans.", "Tiens. Il y a cent ans, justement, on a quelqu'un."] } }),
        sp('machinerie', 'tableau', 'tableau électrique', { look: (s) => s.f.plombs ? "Samia a tout réparé. Elle monte la garde devant." : "Le tableau du chantier. Il alimente les projecteurs de la cuisine. Un courant d'air, et tout saute.",
          use: (s) => s.f.plombs ? "Samia est devant. Et elle n'a peur de rien, ce qui est vexant." : ["Je passe la main dedans… Oh, ça picote.", sfx('off'), { fx: 'noir' }, wait(700), SA("Hé ! Qui a éteint ? Bon. Je descends au tableau."), set('plombs'), wait(400), "Elle est partie en courant. Et quand on court, on oublie des choses."] }),
        sp('machinerie', 'samia', 'Samia', { person: true, if: (s) => s.f.plombs, look: "Samia. Elle mange un sandwich à côté du tableau, au cas où il aurait encore des idées.", talk: [{ talk: 'samia' }], take: "Elle est bien vivante. Ça se manipule mal.",
          with: { ordre: 'ORDRE', noyau: SA("Un noyau ? Moi, je préfère ce qu'il y a autour. Sur du pain grillé."), '*': SA("Un objet qui flotte. J'ai fait trois châteaux, tu sais. Il m'en faut plus.") } })],
    },
  };

  /* ------------------------------------------------------------ Scènes */
  // Partout ailleurs, ces noms en majuscules renvoient aux scènes ci-dessous.
  const scenes = {
    CAGE: (s) => ({
      anselme: s.f.mp ? ["Allô ? Est-ce que tout le monde va bien ?", M("Très bien, mon petit. Le tien, c'est le siècle avec les moustaches ?"), F("Je vais comme on va à mon âge. J'ai des courants d'air.")] : ["Allô ? Mademoiselle Mado ? Monsieur le… monsieur ?", M("Je t'entends ! On se parle par la cage, mais pour passer des choses, il faudrait un trou plus propre."), F("Il y a le monte-plats, dans la cuisine. Il a toujours fait le lien entre les étages. Et les époques, si on insiste.")],
      mado: s.f.mp ? ["Ohé, les garçons ! Du nouveau ?", A("Je fais de mon mieux, mademoiselle."), F("Les murs tiennent. C'est déjà ça.")] : ["Ohé, là-dedans !", A("Je suis là ! Enfin, j'étais là !"), F("Essayez le monte-plats, dans la cuisine. Chacun le sien. Il faut qu'il marche aux trois époques.")],
      fantome: s.f.mp ? ["Vous êtes toujours là ? Enfin, toujours avant ?", A("Oui, monsieur le fantôme."), M("Et toi, tu as retrouvé ton nom ?"), "Non. Mais je l'ai sur le bout du toit. De la langue."] : ["Hou. Pardon, c'est un réflexe. Allô ?", M("On t'entend ! Le monte-plats, il est comment, chez toi ?"), "Cloué. Dans la cuisine. Je vais voir ce que je peux faire."],
    })[s.who],
    MP: (s) => s.f.mpA && s.f.mpB && s.f.mpC ? [wait(300), sfx('bell'), wait(500), A("Ça a sonné ! Il y a de la lumière au fond !"), M("Je vois ta main, mon petit ! Elle est en noir et blanc !"), F("Le monte-plats relie les trois époques. Je l'avais dans le ventre depuis le début."), set('mp'), sfx('ok'),
      N("Tu peux maintenant envoyer un objet à une autre époque, depuis n'importe où : touche l'objet, puis le portrait de celui qui le reçoit."), A("Je descends voir monsieur Célestin. Lui seul sait ce qui manque à sa machine.")]
      : [["mpA", A], ["mpB", M], ["mpC", F]].filter(([k]) => s.f[k]).length === 1 ? N("Un monte-plats sur trois. Il faut le remettre en marche aux trois époques.") : N("Deux monte-plats sur trois. Encore un !"),
    ENVOI: "Pour envoyer un objet, je le choisis, puis je touche le portrait de celui qui doit le recevoir.",
    POT: (s) => !s.f.vuEtoile ? LU("Touche pas ! C'est MON pot ! Y a rien dedans ! Rien du tout !") : ["Mademoiselle Lucie, je sais que l'étoile est dans ce pot.", LU("…Qui te l'a dit ?"), "Une photographie. C'est compliqué.",
      LU("Si la machine marche, Célestin s'en va demain. Si je la plante, il reste, et il pousse d'autres étoiles."), set('avoue'), LU("Je la rendrai à personne. Les grands, ils mentent tous. Sauf moi, plus tard.")],
    CREUX: (s) => s.f.gotOurs ? "Il n'y a plus rien. Juste de la place." : ["Je passe à travers le plâtre… Un fil, une souris polie, et…", wait(400), set('gotOurs'), give('ours'), sfx('ok'), "Un ours en peluche. Oublié depuis cent ans. Il y a un nom sur son collier : « Général Moustache »."],
    OURS: (s) => !s.f.vuEtoile ? [LV("Mon ours ! Il était tombé derrière l'armoire de la 13. J'avais huit ans… Où l'avez-vous trouvé ?"), "Un ami commun. Un peu pâle.", LV("Gardez-le-moi un instant. Si je le prends maintenant, je vais pleurer sur le registre.")]
      : [LV("Général Moustache ! C'était ça, son nom ! Personne d'autre ne le savait."), "Écrivez-lui, Lucie. À la petite. Dites-lui de rendre l'étoile.", LV("Elle ne croit personne."), "Elle croira celle qui connaît le nom de l'ours.", wait(500), sfx('write'), LV("Voilà. C'est la lettre que j'aurais voulu recevoir."), drop('ours'), give('lettre'), set('gotLettre'), sfx('ok')],
    LETTRE: [LU("Une lettre pour moi ? « Chère Lucie, Général Moustache va bien. » Mais comment… ?!"), wait(500), LU("« Célestin partira quand même. Mais si tu lui rends son étoile, et si tu lui dis pourquoi, il reviendra chaque été. »"), LU("« Je le sais. J'ai attendu cinquante ans pour te l'écrire. »"), wait(700),
      LU("…Tiens. Elle était en train de prendre racine."), drop('lettre'), give('etoile'), sfx('ok'), LU("Mon pot est vide, maintenant. Tu me trouveras autre chose à planter ?"), { peek: 'hallB', x: 400, y: 62, set: 'etes', t: "1976. Le mur s'est couvert de photos. Célestin est revenu. Chaque été." }, M("Lucie sourit. Je ne l'avais jamais vue sourire. Enfin, si : depuis toujours, maintenant.")],
    ORDRE: (s) => s.f.arbre && s.f.oeuvre ? [SA("Voyons. Ordre du propriétaire, signé. Avec une locomotive."), SA("Un avocatier centenaire dans le jardin, arbre remarquable. Vu."), SA("Un Bolduc sur le mur de la 13, œuvre classée. Vu aussi."), wait(400), SA("Trois motifs. Je remballe ! Franchement, ça me soulage. Il est beau, cet hôtel."), set('sauve'), drop('ordre'), sfx('ok'),
      "J'ai senti quelque chose se dénouer. Dans les fondations.", SA("Tiens, il me reste un pot d'antirouille. Je l'oublie là. Exprès."), give('antirouille')]
      : [set('knowMotifs'), SA("L'ordre du propriétaire, c'est un bon début. Mais le contrat est clair : il me faut aussi deux motifs légaux."), SA(!s.f.arbre && !s.f.oeuvre ? "Un arbre remarquable, et une œuvre classée. Là, je n'ai ni l'un ni l'autre." : s.f.arbre ? "L'arbre, je l'ai vu. Il me manque l'œuvre classée." : "L'œuvre, je l'ai vue. Il me manque l'arbre remarquable.")],
    LEVIER: (s) => !s.f.levier ? [set('knowLevier'), "Il est soudé par la rouille. Il aurait fallu le protéger il y a cent ans."]
      : !pret(s) ? ["Il bouge ! Mais la machine attend encore.", s.f.regul ? null : "En 1926, il manque l'étoile du régulateur.", s.f.moteur ? null : "En 1976, le moteur n'a pas de courroie.", s.f.horloge ? null : "Et mon horloge, dans le hall, n'a pas d'aiguilles."] : 'NOM',
    NOM: ["Tout est prêt. Je tire… Ma main passe au travers.", CE("Allô ? Ici Célestin, en 1926 ! La machine n'obéit qu'à ce qui a un nom !"), M("Alors, mon grand. De qui es-tu le fantôme ?"), { choose: [
      { t: "D'Anselme, le groom ?", do: [A("Je me permets de signaler que je vais bien."), "Non. Trop poli. Ce n'est pas moi."] },
      { t: 'De Célestin, l’inventeur ?', do: [CE("Moi ? Je pars demain pour Genève, en pleine forme."), "Non. Je ne sais même pas compter."] },
      { t: 'D’un client de la chambre 13 ?', do: [M("Personne n'a jamais voulu de la 13."), "C'est vrai. Je l'aurais senti."] },
      { t: "De personne. De l'hôtel.", do: ['FIN'] }] }],
    FIN: [wait(500), "Né en 1901, avec un architecte. Froid à la tête quand il neige. Mal aux carreaux.", "Je ne suis pas le fantôme de quelqu'un. Je suis le fantôme de quelque part.", { fx: 'flash' }, sfx('temps'), set('nom'), wait(600), A("Vous êtes… l'hôtel ?"), "Je suis l'Hôtel des Trois Minuits. Enchanté.", wait(400), sfx('lever'), { fx: 'secousse' }, set('fini'), wait(900), sfx('gong'), wait(700), N("Minuit sonne. En 1926, en 1976 et en 2026. Pour la première fois, en même temps."),
      { place: { anselme: ['cabine', 96, 150], mado: ['cabine', 150, 154], fantome: ['cabine', 206, 150] } }, sfx('bell'), wait(500), M("Alors c'est ça, un groom de 1926. Tu es encore plus poli en couleurs."), A("Mademoiselle Mado. Monsieur l'Hôtel. C'est l'étage le plus haut où je sois allé."),
      F("Il faut redescendre. Chacun chez soi. Mais gardez vos chambres : je n'oublie jamais un client."), M("Tu vas rester tout seul, là-bas ?"), F("Un hôtel n'est jamais seul. Il attend."), wait(500), sfx('bell'),
      { who: 'anselme' }, { place: { anselme: ['hallA', 330, 154], mado: ['hallB', 330, 154], fantome: ['hallC', 330, 154] } }, wait(500), OC("Anselme ! Il est minuit passé ! Où étiez-vous ?"), A("Dans l'avenir, Madame. C'est très bien. Il faudra juste prévoir des avocats."),
      { who: 'mado' }, wait(400), LV("Bonne année, Mado. Vous restez un peu ? Célestin arrive par le train du matin."), M("Je reste. Et je vous offre la courroie."),
      set('ouvert'), { who: 'fantome' }, wait(700), N("Six mois plus tard, en 2027. L'Hôtel des Trois Minuits a rouvert ses portes."), TV("Chambre 13, c'est complet jusqu'en 2031. Tout le monde veut dormir sous le Bolduc."), SA("Et moi je veux un avocat. Sur du pain grillé. Du jardin."), wait(400), F("Il y a des valises dans l'entrée, des enfants dans l'escalier, et de la lumière à toutes mes fenêtres."), F("Je ne suis plus un fantôme. Quand il y a du monde dedans, ça s'appelle juste un hôtel."), { end: true }],
  };

  /* --------------------------------------------------------- Dialogues */
  const talks = {
    octavie: { hello: (s) => s.seen['octavie.bye'] ? null : OC("Anselme. Votre bouton du haut."), bye: OC("Marchez, Anselme. Ne trottez pas."), topics: [
      { id: 'panne', t: "L'ascenseur est en panne, Madame.", do: [OC("Je le vois bien. Monsieur Valbrun prétend qu'on lui a volé une pièce. Un soir de réveillon !"), OC("Demandez-lui laquelle, au lieu de me regarder avec cet air de valise.")] },
      { id: 'lucie', t: 'Mademoiselle Lucie va bien ?', do: [OC("Ma fille a perdu son ours, elle a de la terre partout, et elle a volé la louche du chef. C'est une soirée normale."), OC("Elle adore monsieur Valbrun. Il part demain. Je n'ose pas le lui dire deux fois.")] },
      { id: 'treize', t: 'Et la chambre 13, Madame ?', do: OC("Je l'ai fait repeindre en blanc et personne n'en veut. Allez donc cirer son parquet, ça l'encouragera.") },
      { id: 'argent', if: (s) => s.f.knowArgent && !s.f.autorise, t: 'Puis-je emprunter une fourchette et un couteau ?', do: [OC("L'argenterie ? Et pour combien de temps ?"), { choose: [
        { t: 'Cinq minutes, Madame.', do: OC("Personne n'a jamais rien rendu en cinq minutes. Refusé.") }, { t: "Jusqu'à demain, Madame.", do: OC("Demain, c'est l'année prochaine. Refusé.") },
        { t: 'Un siècle, tout au plus.', do: [OC("Un siècle ! Voilà au moins un délai réaliste. Accordé, Anselme. Mais pas un jour de plus."), set('autorise'), sfx('ok')] }, { t: 'Pour toujours, Madame.', do: OC("Votre honnêteté vous perdra. Refusé.") }] }] }] },
    gaspard: { bye: GA("File. Et ferme la porte, mes soufflés écoutent."), topics: [
      { id: 'manivelle', if: (s) => !s.f.gotManivelle, t: 'Chef, c’est la manivelle du monte-plats ?', do: [GA("C'est ma louche ! Enfin, c'est ce qui me sert de louche. La vraie a disparu."), GA("Rends-moi ma louche, et tu auras ta ferraille.")] },
      { id: 'louche', if: (s) => !s.f.gotManivelle, t: 'Où avez-vous perdu votre louche ?', do: GA("Perdue, non. Volée ! Par une personne d'un mètre vingt, avec des tresses. Elle est partie vers le jardin d'hiver.") },
      { id: 'argent', if: (s) => !s.f.gotCouverts, t: "Puis-je emprunter de l'argenterie ?", do: (s) => s.f.autorise ? GA("Si Madame a dit oui… Sers-toi, au bout de la table.") : [set('knowArgent'), GA("Pas sans l'accord de Madame. Elle compte les fourchettes tous les soirs. Avec sa règle.")] },
      { id: 'bisque', t: 'Comment va la bisque ?', do: GA("Elle me tient tête. Je la respecte pour ça.") }] },
    celestin: { hello: (s) => s.seen['celestin.bye'] ? null : CE("Vous êtes groom ? Vous portez les choses ? Portez-moi loin d'ici."), bye: CE("Je reste avec elle. Elle fait semblant de dormir."), topics: [
      { id: 'panne', t: 'Que manque-t-il à votre machine ?', do: [CE("L'étoile ! Une roue à huit branches, le cœur du régulateur. Elle était là à onze heures. Volée !"), CE("Et la machine traverse les époques : il faut qu'elle soit entière partout. Ici, dans cinquante ans, et dans cent ans."), CE("Un moteur qui tourne, un levier qui bouge, et trois horloges à minuit pile. Alors, elle repartira."), set('knowPanne')] },
      { id: 'voleur', if: (s) => s.f.knowPanne && !s.f.gotEtoile, t: 'Qui a pu prendre l’étoile ?', do: [CE("Je n'ai vu personne. À part la petite Lucie, qui m'apportait un gâteau de terre."), CE("Le photographe est passé, aussi. Dommage, il n'avait plus de magnésium. Une photo, ça ne ment pas.")] },
      { id: 'cle', if: (s) => !s.f.gotCle, t: "C'est quoi, cette petite clé ?", do: [CE("La clé d'un train mécanique. Je l'ai fabriqué pour Lucie, comme cadeau d'adieu. Et j'ai perdu le paquet."), CE("Prenez-la. Si le train réapparaît un jour, qu'il serve à un enfant."), set('gotCle'), give('cletrain')] },
      { id: 'part', t: 'Vous partez vraiment demain ?', do: (s) => s.f.etes ? CE("Oui, mais je reviens cet été. Une demoiselle me l'a fait promettre. Elle avait une lettre très bien écrite.") : CE("À Genève. Ici, plus personne n'a besoin de moi. La petite ne me parle même plus.") }] },
    lucie: { hello: (s) => s.seen['lucie.bye'] ? null : LU("T'as pas le droit d'être là. Moi si. J'habite ici."), bye: LU("Et marche pas sur mes graviers !"), topics: [
      { id: 'louche', if: (s) => !s.f.gotLouche, t: 'Est-ce la louche du chef ?', do: [LU("Non. C'est ma pelle. Je la prête pas."), LU("Mais je l'échange. Contre quelque chose qui fait du bruit.")] },
      { id: 'pot', if: (s) => !s.f.etes, t: 'Que plantez-vous dans ce pot ?', do: 'POT' },
      { id: 'croire', if: (s) => s.f.avoue && !s.f.etes, t: "Comment vous convaincre ?", do: [LU("Je fais confiance qu'aux gens qui connaissent le nom de mon ours. Et personne le connaît, je l'ai jamais dit."), LU("Même Célestin le sait pas. Il y a que moi.")] },
      { id: 'cel', t: 'Aimez-vous bien monsieur Célestin ?', do: (s) => s.f.etes ? LU("Il revient cet été ! Il a promis ! Et moi j'ai craché, donc ça compte.") : LU("Je lui parle plus. Comme ça, quand il partira, j'aurai de l'avance.") },
      { id: 'planter', if: (s) => s.f.etes && !s.f.arbre, t: 'Que voulez-vous planter, maintenant ?', do: LU("Un truc que personne connaît. Un truc qui devient grand, et qu'on a pas le droit de couper.") }] },
    lucie76: { hello: (s) => s.seen['lucie76.bye'] ? null : LV("Bonsoir. Nous sommes complets. Non, je plaisante. Nous sommes vides."), bye: LV("Le petit déjeuner est à huit heures. S'il y a des clients."), topics: [
      { id: 'asc', t: "Et cet ascenseur ?", do: (s) => s.f.etes ? LV("Il a marché une fois, en 1926, une seconde. Célestin essaie de le réparer chaque été. Il dit qu'il faut attendre « les deux autres ».") : LV("En panne depuis une nuit de 1926. J'avais huit ans, et j'ai fait une bêtise. Ne me demandez pas.") },
      { id: 'etoile', if: (s) => s.f.vuEtoile && !s.f.etes, t: "J'ai vu l'étoile, sur la photo.", do: [LV("…Alors vous savez. Je l'ai cachée pour que Célestin reste. Il est parti le lendemain, et il n'est jamais revenu."), LV("Si je pouvais parler à la petite que j'étais… Mais elle ne croyait personne. Seulement ceux qui savaient le nom de mon ours."), LV("Et ce nom, je l'ai oublié. C'est bête, hein ? L'ours est tombé derrière l'armoire de la 13. Il doit y être encore."), set('knowOurs')] },
      { id: 'cel', if: (s) => s.f.etes, t: 'Qui est ce monsieur, sur les photos ?', do: LV("Célestin. Mon meilleur ami depuis cinquante étés. J'ai failli le perdre pour une histoire de jardinage.") },
      { id: 'gamin', t: "Le petit garçon du jardin est à vous ?", do: [LV("Thierry ? Ses parents sont bloqués dans la vallée, la route est coupée. Il s'ennuie."), LV("Il m'a dit que plus tard, il raserait l'hôtel. À huit ans ! Il n'y a pas un seul jouet ici, c'est vrai.")] },
      { id: 'vente', t: "Un aspirateur, peut-être ?", do: LV("Vous êtes la quatrième cette semaine. Les autres sont encore là, ils jouent aux cartes au deuxième.") }] },
    josiane: { hello: (s) => s.seen['josiane.bye'] ? null : JO("Si c'est pour la critique, on ferme. Si c'est pour un compliment, on ouvre."), bye: JO("Allez, zou. J'ai du surgelé qui m'attend."), topics: [
      { id: 'prise', if: (s) => !s.f.prise, t: 'J’aurais besoin de votre prise, cinq minutes.', do: [set('knowPrise'), JO("Débrancher mon congélateur ? Et pourquoi je ferais ça ?"), { choose: [
        { t: 'Parce que la poussière, c’est mauvais pour la santé.', do: JO("La poussière, ça immunise. Ma mère en mettait dans la soupe.") }, { t: 'Parce que vous ferez des économies.', do: JO("C'est la patronne qui paie. Trouvez mieux.") },
        { t: "Parce qu'une cuisine moderne a un monte-plats qui marche.", do: [JO("Moderne ? Vous avez dit moderne ?"), JO("Le jury passe en janvier… Bon. Cinq minutes. Je tiens la main du congélateur."), set('prise'), sfx('off')] }, { t: 'Parce que je vous le demande gentiment.', do: JO("Ici, on ne connaît pas. Recommencez avec un argument.") }] }] },
      { id: 'concours', t: 'Que voulez-vous, dans la vie ?', do: [JO("Gagner. Regardez l'affiche, au mur. Tout est dessus."), JO("Et que quelqu'un finisse mes cordons-bleus.")] },
      { id: 'noyau', t: "L'avocat, c'est bon ?", do: JO("Aucune idée. C'est vert, c'est cher, et ça a une bille dedans. Le monsieur de la 13 adore.") }] },
    pommeroy: { bye: PO("Refermez doucement. J'ai l'oreille absolue et le sommeil relatif."), topics: [
      { id: 'faim', if: (s) => !s.f.gotAvocat, t: 'Vous avez dîné ?', do: PO("J'attends mon entrée depuis une heure. J'ai déjà noté le silence : trois sur vingt.") },
      { id: 'tache', if: (s) => s.f.tache && !s.f.oeuvre, t: 'Vous regardez cette tache ?', do: [PO("Je ne vois qu'elle ! Une chambre à quatre-vingts francs, et un mur souillé ! Je vais l'écrire en majuscules."), { choose: [
        { t: 'Une tache ? Mais c’est du bordeaux !', do: PO("Je le vois bien que c'est du bordeaux ! C'est même ce qui m'attriste.") }, { t: 'Une tache ? Mais c’est un Rembrandt !', do: PO("Rembrandt peignait des gens, madame. En général, on voyait qui.") },
        { t: 'Une tache ? Mais c’est un Bolduc !', do: (s) => !s.f.knowRevue ? [PO("Un quoi ? Vous venez de lire ce nom sur ma revue ?"), "Je vais la regarder d'un peu plus près, votre revue."] : [PO("Un B… un Bolduc ? Ici ? Attendez."), wait(500), PO("Ce geste. Cette chute. Ce désespoir du poignet ! C'est un Bolduc de la grande époque !"), PO("J'écris au ministère. Que personne ne lave ce mur. JAMAIS."), set('oeuvre'), { peek: 'chambreC', x: 240, y: 66, t: "2026. Un cadre, une corde, une plaque : « Œuvre classée »." }, sfx('ok')] },
        { t: 'Une tache ? Où ça ?', do: PO("Madame. Elle fait un mètre cinquante.") }] }] },
      { id: 'art', t: "L'art, ça vous rapporte ?", do: PO("De la considération. Et parfois un fromage. Ma revue est sur le lit, si vous voulez vous élever.") },
      { id: 'oeuvre', if: (s) => s.f.oeuvre, t: "Vous avez l'air ému.", do: PO("J'ai dormi trois nuits face à un Bolduc sans le reconnaître. Je me suis retiré une étoile.") }] },
    thierry: { bye: TH("Salut. De toute façon tout le monde s'en va."), topics: [
      { id: 'quoi', if: (s) => !s.f.train, t: "Qu'est-ce que tu construis ?", do: [TH("Une tour. Et après je la casse. C'est la meilleure partie."), TH("Quand je serai grand, je casserai cet hôtel. Il y a même pas un jouet.")] },
      { id: 'jouet', if: (s) => !s.f.train, t: 'Quel jouet te ferait plaisir ?', do: TH("Un train. Un qui marche tout seul. Mais ça existe pas, ici. Ici, il y a que des cendriers.") },
      { id: 'train', if: (s) => s.f.train, t: 'Il roule bien ?', do: TH("Il a fait douze fois le tour du bassin ! Je reviendrai ici toute ma vie !") }] },
    thierry26: { hello: (s) => s.seen['thierry26.bye'] ? null : s.f.train ? TV("Bonsoir ! Un fantôme ? Chic. Le train passait aussi par le couloir hanté.") : [TV("Qui a parlé ? Personne. C'est le vent. J'ai signé pour raser le vent aussi.")], bye: (s) => s.f.train ? TV("À bientôt, cher courant d'air.") : TV("Ce bâtiment me parle. Vivement l'aube."), topics: [
      { id: 'raser', if: (s) => !s.f.train, t: 'Pourquoi raser cet hôtel ?', do: [TV("Parce que j'y ai passé la pire soirée de mon enfance. 31 décembre 1976. Huit ans, et pas un jouet."), TV("Je me suis juré de revenir avec de la dynamite. Il y a des enfants qui tiennent leurs promesses.")] },
      { id: 'ordre', if: (s) => s.f.train && !s.f.gotOrdre, t: 'Vous ne voulez plus le raser ?', do: [TV("Raser ça ? Mais c'est ici que j'ai eu mon premier train ! Quelqu'un a dû signer à ma place."), TV("Tenez, un ordre d'arrêt. Donnez-le à Samia, à la machinerie. Je l'oublie sur le comptoir, si ça vous arrange."), set('gotOrdre'), give('ordre'), sfx('ok')] },
      { id: 'train', if: (s) => s.f.train, t: 'Et ce train ?', do: TV("Une dame très orange me l'a offert. Je ne l'ai jamais revue. J'ai acheté onze aspirateurs, au cas où.") }] },
    samia: { hello: (s) => s.seen['samia.bye'] ? null : [SA("Ah, un fantôme. Salut. Mets un casque."), "Vous n'avez pas peur ?", SA("J'ai démoli trois châteaux. Vous êtes toujours polis, et vous n'aidez jamais.")], bye: SA("Fais gaffe à la dynamite."), topics: [
      { id: 'quand', if: (s) => !s.f.sauve, t: 'Quand est-ce que ça explose ?', do: SA("À l'aube. Deux boutons, un café, et hop. C'est dommage, il a de belles poutres.") },
      { id: 'arret', if: (s) => !s.f.sauve, t: "Qu'est-ce qui pourrait tout arrêter ?", do: [SA("Trois choses, c'est dans mon contrat. Un ordre signé du propriétaire, un arbre remarquable et une œuvre classée."), SA("Il me faut les trois. Je n'ai jamais vu ça. Mais je ne demande que ça."), set('knowMotifs')] },
      { id: 'biche', if: (s) => !s.f.plombs, t: 'Je peux emprunter votre pied-de-biche ?', do: [set('knowOubli'), SA("Mon préféré ? Jamais de la vie. Je le quitte pas des yeux, sauf si les plombs sautent.")] },
      { id: 'qui', t: 'Vous en avez vu, des fantômes ?', do: [set('indice4'), SA("Plein. Des comtesses, des moines. Mais toi, t'es bizarre. Quand tu parles, ça vient de partout. Des murs, même."), "Je manque de précision, c'est tout."] },
      { id: 'sauve', if: (s) => s.f.sauve, t: 'Merci, Samia.', do: SA("Remercie l'arbre. Et mange moins de crépi, t'as une voix de plâtre.") }] },
  };

  /* ------------------------------------------------- Carnet et indices */
  const mp = (s) => s.f.mp;
  const goals = [
    { id: 'a', t: '1926 : réparer le monte-plats', when: () => true, done: (s) => s.f.mpA, h: ["Le chef remue sa bisque avec la manivelle du monte-plats. Il veut sa vraie louche.", "Lucie a la louche, dans le jardin d'hiver. Elle l'échange contre quelque chose de bruyant.", "Utilise le sifflet sur Lucie, la louche sur le chef, puis la manivelle sur le monte-plats."] },
    { id: 'b', t: '1976 : déboucher le monte-plats', when: () => true, done: (s) => s.f.mpB, h: ["Mado vend le bon outil. Il lui faut une prise.", "Josiane ne cédera qu'au bon argument. L'affiche de la cuisine dit ce qu'elle veut.", "Parle à Josiane de cuisine moderne, puis utilise le Cyclone 3000 sur le monte-plats."] },
    { id: 'c', t: '2026 : déclouer le monte-plats', when: () => true, done: (s) => s.f.mpC, h: ["Le fantôme ne porte que ce qui est oublié. Samia garde l'œil sur son pied-de-biche.", "Si les plombs sautaient, elle partirait en courant. Le tableau est dans la machinerie.", "Utilise le tableau électrique, reviens prendre le pied-de-biche, puis utilise-le sur le monte-plats."] },
    { id: 'panne', t: 'Comprendre la panne', when: mp, done: (s) => s.f.knowPanne, h: ["L'inventeur est à la machinerie, en 1926.", "Avec Anselme, demande à Célestin ce qui manque à sa machine."] },
    { id: 'photo', t: 'Trouver qui a pris l’étoile', when: (s) => mp(s) && s.f.knowPanne, done: (s) => s.f.vuEtoile, h: ["Une photo ne ment pas. L'appareil de 1926 n'a plus de quoi faire un éclair.", "En 1976, le client de la 13 a un cube flash. Une fois la photo prise, regarde le mur du hall… de très près.", "Envoie le cube flash à Anselme pour l'appareil du jardin d'hiver, puis la loupe de Célestin à Mado pour la photo du hall."] },
    { id: 'lucie', t: "Convaincre la petite Lucie de rendre l'étoile", when: (s) => s.f.vuEtoile, done: (s) => s.f.etes, h: ["Elle ne croit que ceux qui connaissent le nom de son ours. Parles-en à la Lucie de 1976.", "L'ours est tombé derrière l'armoire de la 13. Cent ans plus tard, le mur est creux, et un fantôme passe partout.", "Le fantôme prend l'ours en 2026, Mado le donne à Lucie en 1976, et Anselme remet la lettre à Lucie en 1926."] },
    { id: 'regul', t: "Remettre l'étoile dans la machine", when: (s) => s.f.etes, done: (s) => s.f.regul, h: ["Elle va dans la machinerie, en 1926.", "Avec Anselme, utilise l'étoile sur le régulateur."] },
    { id: 'moteur', t: '1976 : réparer le moteur', when: (s) => mp(s) && (s.f.knowPanne || s.f.knowMoteur), done: (s) => s.f.moteur, h: ["Va voir le moteur, dans la machinerie de 1976.", "Il lui faut une courroie. Il y en a une dans l'aspirateur, et un tournevis sur l'établi.", "Regarde le moteur, combine le tournevis et le Cyclone 3000, puis pose la courroie sur le moteur."] },
    { id: 'horloge', t: "2026 : remettre l'horloge à minuit", when: (s) => mp(s) && s.f.knowPanne, done: (s) => s.f.horloge, h: ["Elle n'a plus d'aiguilles. Il faut deux choses longues et fines.", "Des couverts en argent feraient l'affaire. Ceux de 1926 ne sortent pas sans l'accord de Madame Octavie.", "Demande l'argenterie à Octavie pour « un siècle, tout au plus », prends les couverts, envoie-les au fantôme, et utilise-les sur l'horloge."] },
    { id: 'chantier', t: '2026 : empêcher la démolition', when: mp, done: (s) => s.f.sauve, h: ["Demande à Samia ce qui pourrait tout arrêter.", "Il faut trois choses : l'ordre du propriétaire, un arbre remarquable et une œuvre classée.", "Quand l'arbre et l'œuvre existent, donne l'ordre signé à Samia, dans la machinerie."] },
    { id: 'thierry', t: 'Faire changer Thierry d’avis', when: mp, done: (s) => s.f.gotOrdre, h: ["En 2026, c'est trop tard. En 1976, il a huit ans, et il s'ennuie.", "Un train mécanique dort sous les gravats du jardin d'hiver, en 2026. Célestin a la clé, en 1926.", "Combine le train et la petite clé, fais offrir le train par Mado à Thierry, puis parle à Thierry en 2026."] },
    { id: 'arbre', t: 'Obtenir un arbre remarquable', when: (s) => mp(s) && s.f.knowMotifs, done: (s) => s.f.arbre, h: ["Un arbre remarquable, c'est un arbre qui a eu le temps. Il faut planter en 1926.", "L'avocat du critique, en 1976, a un beau noyau. Le grand pot sera libre quand Lucie aura rendu l'étoile.", "Mado sert l'avocat-crevettes à la 13, envoie le noyau à Anselme, et il le plante dans le grand pot."] },
    { id: 'oeuvre', t: 'Obtenir une œuvre classée', when: (s) => mp(s) && s.f.knowMotifs, done: (s) => s.f.oeuvre, h: ["Le critique de la 13 adore l'art abstrait. Il manque quelque chose sur son mur.", "Une belle tache de vin, en 1926, ferait l'affaire. Anselme n'osera pas exprès : il lui faut un parquet très glissant.", "Envoie la cire à Anselme, pour le parquet de la 13, puis utilise le vin sur le mur. En 1976, lis la revue sur le lit et dis au critique que c'est un Bolduc."] },
    { id: 'levier', t: '2026 : débloquer le levier rouillé', when: (s) => mp(s) && (s.f.sauve || s.f.knowLevier), done: (s) => s.f.levier, h: ["Contre la rouille, il aurait fallu agir il y a cent ans.", "Quand Samia arrêtera le chantier, elle laissera un pot d'antirouille.", "Envoie l'antirouille à Anselme, et utilise-le sur le levier de 1926."] },
    { id: 'nom', t: 'Tirer le levier', when: (s) => pret(s), done: (s) => s.f.fini, h: ["C'est au fantôme de le faire, en 2026. Mais la machine veut un nom.", "Il est né en 1901 avec un architecte, il a mal aux carreaux et froid au toit.", "Ce n'est pas le fantôme de quelqu'un : c'est celui de l'hôtel."] },
  ];

  const intro = [{ place: { anselme: ['cabine', 96, 150], mado: ['cabine', 150, 154], fantome: ['cabine', 206, 150] } }, N("Hôtel des Trois Minuits, 31 décembre, 23 h 59."), A("Mesdames, messieurs, l'ascenseur Valbrun ! Inauguration, ce soir, en 1926 !"), M("1926 ? Tu retardes, mon petit. On est en 1976."), F("2026. Pardon. Je ne voulais pas gâcher l'ambiance."), wait(300), sfx('gong'), { fx: 'secousse' }, wait(800),
    A("Pourquoi est-ce que je vois à travers ce monsieur ?"), F("C'est réciproque, vous savez."), sfx('bell'), { fx: 'flash' }, { place: { anselme: ['hallA', 340, 152], mado: ['hallB', 340, 152], fantome: ['hallC', 340, 152] } }, wait(400),
    N("L'ascenseur s'est coincé entre trois époques. Chacun est renvoyé chez soi, la même nuit, dans le même hôtel."), A("Je suis revenu. Mais je les entends encore, dans la cage de l'ascenseur !"), F("Il y a un monte-plats dans la cuisine. S'il marchait aux trois époques, on pourrait se passer des choses."), M("Alors au travail. Chacun le sien !"),
    N("Les trois portraits permettent de changer de personnage et d'époque, à tout moment.")];

  root.APP_DATA = { title: 'Hôtel des Trois Minuits', cast, items, combine, fallback, rooms, scenes, talks, goals, intro, pret };
})(typeof window !== 'undefined' ? window : globalThis);

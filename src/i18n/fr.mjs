export default {
  friends: [
    ["Que fait {name} un samedi de libre ?", "La grasse matinée", "Une excursion", "Une fête à la maison"],
    ["Comment répond {name} dans le groupe ?", "Avec le mème parfait", "Avec un long vocal", "Trois jours plus tard"],
    ["Que sauverait {name} en premier d’un téléphone cassé ?", "Les photos", "Les messages", "Les notes"],
    ["Qu’est-ce qui fait danser {name} ?", "Un tube d’enfance", "Une main tendue", "Rien au monde"],
    ["Quel luxe s’offrirait {name} ?", "Des draps frais chaque jour", "Un chef à domicile", "Un chauffeur à la demande"],
    ["Comment est {name} à l’aéroport ?", "À la porte très en avance", "En boutique jusqu’à l’embarquement", "Au pas de course"],
    ["Que ferait {name} avec un gain inattendu ?", "Réserver un voyage", "Inviter tout le monde", "Tout économiser"],
    ["Qu’est-ce qui gâche un film pour {name} ?", "Les bavardages", "Une fin prévisible", "Pas de quoi grignoter"],
    ["Où {name} aimerait se réveiller demain ?", "Dans un chalet au bord d’un lac", "En pleine ville", "Sur une île tropicale"],
    ["Quel rôle prend {name} en voiture ?", "Au volant", "Aux platines", "Au ravitaillement"],
    ["Quel talent {name} aimerait acquérir en une nuit ?", "Jouer de tous les instruments", "Parler toutes les langues", "Cuisiner comme un chef"],
    ["Qu’est-ce qui tente {name} à minuit ?", "Un en-cas salé", "Une douceur", "Encore un épisode"],
    ["Qu’est-ce que {name} risque d’oublier en voyage ?", "Un chargeur", "Une brosse à dents", "Le chemin du retour"],
    ["Quelle surprise ferait le plus plaisir à {name} ?", "Une grande fête", "Une lettre manuscrite", "Une sortie mystère"],
    ["Que fait {name} si le serveur se trompe de plat ?", "Le renvoyer poliment", "Le manger quand même", "Échanger avec un ami"],
    ["Que fait {name} quand le réveil sonne ?", "Se lever d’un bond", "Repousser le réveil en boucle", "Lire ses messages"],
    ["Quelle photo {name} mettrait dans un cadre ?", "Un selfie de groupe", "Un beau paysage", "Un animal qui fait le pitre"],
    ["Quel superpouvoir {name} garderait secret ?", "Se téléporter", "Lire dans les pensées", "Arrêter le temps"],
    ["Comment joue {name} aux jeux de société ?", "Lit toutes les règles", "Joue pour gagner", "Profite de la compagnie"],
    ["Que manquerait-il le plus à {name} sans téléphone ?", "La musique", "Les cartes", "Les discussions de groupe"],
    ["Quelle invitation {name} accepterait en premier ?", "Une soirée karaoké", "Un cours de cuisine", "Une randonnée à l’aube"],
    ["Qu’est-ce qui fait le plus rire {name} ?", "Les jeux de mots nuls", "Les vieilles blagues entre amis", "Les gens qui se retiennent de rire"],
    ["Que fait {name} en arrivant dans une nouvelle ville ?", "Chercher une bonne table", "Flâner sans carte", "Visiter les incontournables"],
    ["Quel compliment touche le plus {name} ?", "Tu me fais rire", "Je peux compter sur toi", "Tu m’inspires"],
  ],
  impostor: {
    food: ["Pizza", "Sushi", "Pop-corn", "Crêpes", "Burger", "Glace", "Noix de coco", "Banane", "Hot-dog", "Chocolat", "Carotte", "Ail", "Croissant", "Pastèque", "Spaghetti", "Fromage", "Olive", "Fraise", "Cornichon", "Gaufre"],
    places: ["Aéroport", "Plage", "Bibliothèque", "Hôpital", "Cinéma", "Zoo", "École", "Stade", "Sauna", "Hôtel", "Supermarché", "Désert", "Île", "Volcan", "Aire de jeux", "Château", "Boulangerie", "Musée", "Gare", "Piscine"],
    things: ["Parapluie", "Brosse à dents", "Appareil photo", "Oreiller", "Guitare", "Miroir", "Boussole", "Clé", "Bougie", "Ciseaux", "Ballon", "Sac à dos", "Horloge", "Casque", "Aimant", "Écouteurs", "Skateboard", "Lunettes de soleil", "Micro-ondes", "Télécommande"],
    animals: ["Manchot", "Pieuvre", "Éléphant", "Girafe", "Requin", "Panda", "Crocodile", "Chauve-souris", "Escargot", "Flamant rose", "Kangourou", "Hérisson", "Perroquet", "Papillon", "Dauphin", "Caméléon", "Lion", "Ours polaire", "Hibou", "Araignée"],
  },

  "ui": {
    "format.friends.name": "Qui me connaît le mieux ?",
    "format.friends.tagline": "Devinez ce que vos amis choisiraient.",
    "seo.friends.title": "Qui me connaît le mieux ? Quiz entre amis · One More",
    "seo.friends.description": "Créez un quiz sur vos amis avec un seul téléphone. Répondez à tour de rôle et devinez qui connaît le mieux le groupe. Gratuit pour 2 à 12 joueurs.",
    "friends.meta": "2 à 12 joueurs · Un téléphone",
    "friends.rule1": "Chacun son tour, choisissez en secret la réponse qui vous correspond.",
    "friends.rule2": "Montrez les choix au groupe. Les autres votent en même temps avec 1, 2 ou 3 doigts.",
    "friends.rule3": "Révélez votre réponse. Touchez chaque personne qui a vu juste pour lui donner un point.",
    "friends.limit": "12 noms maximum.",
    "friends.rounds": "Questions par personne",
    "friends.extra": "Ajouter une question à vous",
    "friends.help": "Chacun répond à cette question en fin de partie. Laissez tous les champs vides pour passer.",
    "friends.question": "Votre question",
    "friends.example": "Où partir ensemble la prochaine fois ?",
    "friends.choice": "Réponse {number}",
    "friends.incomplete": "Complétez la question et les trois réponses ou effacez tout.",
    "friends.duplicate": "Choisissez trois réponses différentes.",
    "friends.total": "{count} questions",
    "friends.go": "Lancer le quiz",
    "friends.review": "Vérifier les points",
    "friends.adjust": "Touchez un nom pour ajouter ou retirer un point. Les changements sont enregistrés immédiatement.",
    "imp.clueNow": "Au tour de {name} de donner un indice",
    "imp.clueNext": "Indice suivant",
    "imp.clueBack": "Joueur précédent",
    "imp.clueOrder": "Saisissez les noms dans le sens des aiguilles d’une montre pour suivre les tours.",
    "imp.lastClue": "Dernier indice. Discutez de vos soupçons avant de voter.",
    "friends.turn": "Passez le téléphone à {name}",
    "friends.private": "À toi de jouer, à l’abri des regards. Choisis ta réponse et confirme.",
    "friends.lock": "Valider ma réponse",
    "friends.guess": "Quel est le choix de {name} ?",
    "friends.show": "Montrez l’écran au groupe. À trois, votez avec 1, 2 ou 3 doigts.",
    "friends.picked": "Le choix de {name}",
    "friends.correct": "Qui a vu juste ?",
    "friends.points": "Touchez les noms pour attribuer un point.",
    "friends.next": "Au suivant",
    "friends.none": "Personne n’a trouvé",
    "friends.winner": "Connaît le mieux le groupe",
    "friends.zero": "Que de surprises !",
    "friends.zeroNote": "Personne n’a trouvé cette fois. Rejouez avec de nouvelles questions.",
    "friends.scores": "Bonnes réponses",
    "friends.again": "Même groupe, autres questions",
    "friends.edit": "Changer le groupe ou les questions",
    "format.impostor.name": "L’imposteur",
    "format.impostor.tagline": "Un mot secret. Une personne bluffe.",
    "seo.impostor.title": "L’imposteur — le jeu du mot secret · One More",
    "seo.impostor.description": "De 3 à 12 amis sur un téléphone. Donnez des indices et votez en secret pour démasquer l’imposteur. Jouez gratuitement avec vos propres mots.",
    "imp.meta": "3 à 12 joueurs · Un téléphone · 5 min",
    "imp.count": "Mots différents : {count} (4 à 50 requis)",
    "imp.long": "40 caractères maximum par mot.",
    "imp.hint": "Thème montré à l’imposteur",
    "imp.size": "Indiquez 3 à 12 noms ou laissez la liste vide.",
    "imp.pack": "Choisissez un thème",
    "imp.mix": "Au hasard",
    "imp.food": "Cuisine",
    "imp.places": "Lieux",
    "imp.things": "Objets",
    "imp.animals": "Animaux",
    "imp.custom": "Nos mots",
    "imp.words": "Ajoutez 4 à 50 mots différents de 40 caractères maximum, séparés par des virgules ou des retours à la ligne.",
    "imp.deal": "Distribuer les cartes",
    "imp.rules": "Faites tourner le téléphone. Tout le monde voit le même mot sauf l’imposteur, qui ne voit que le thème.",
    "imp.clues": "Dans le sens des aiguilles d’une montre, donnez chacun un indice sans dire le mot. L’imposteur doit bluffer.",
    "imp.rulesVote": "Votez en secret. Si l’imposteur reçoit le plus de voix, vous gagnez. À égalité, il s’échappe !",
    "imp.cards": "Cartes secrètes",
    "imp.vote": "Vote secret",
    "imp.pass": "Passez le téléphone à",
    "imp.alone": "Garde l’écran pour toi.",
    "imp.show": "Voir ma carte",
    "imp.hide": "Masquer et continuer",
    "imp.spy": "Tu es l’imposteur !",
    "imp.bluff": "Tu ne connais que le thème. Écoute bien et fais semblant.",
    "imp.remember": "Retiens le mot sans le prononcer.",
    "imp.start": "{name} commence",
    "imp.talk": "Tour des indices",
    "imp.begin": "Passer au vote",
    "imp.ballot": "Voter",
    "imp.suspect": "Qui bluffe ?",
    "imp.confirm": "Valider mon vote",
    "imp.verdict": "Tout le monde a voté",
    "imp.together": "Montre l’écran à tout le monde avant de révéler le résultat.",
    "imp.reveal": "Révéler l’imposteur",
    "imp.caught": "Démasqué !",
    "imp.escape": "Échappé !",
    "imp.tie": "Égalité ! L’imposteur s’échappe.",
    "imp.was": "L’imposteur était {name}",
    "imp.word": "Mot secret",
    "imp.again": "Nouveau mot",
    "imp.change": "Changer de joueurs ou de thème",
    "editor.facts.next": "Voir le signalement suivant",
    "imp.private": "Pour {name} uniquement",
    "seo.home.title": "One More — jeux de soirée, quiz et jeux à boire entre amis",
    "seo.home.description": "Crée ton propre Jeopardy, quiz ou jeu à boire en une minute et jouez ensemble sur un seul écran. Gratuit, dans le navigateur, sans inscription.",
    "seo.trivia.title": "Jeux de quiz à créer et à jouer entre amis · One More",
    "seo.trivia.description": "Un Jeopardy, un quiz éclair et un jeu de points communs, écrits sur les thèmes que tu choisis. Sur un seul écran, avec ou sans chrono. Gratuit.",
    "seo.party.title": "Jeux à boire entre amis — sur un seul téléphone · One More",
    "seo.party.description": "Action ou vérité, Je n’ai jamais, Le plus du genre à, Les Dents du dragon et Adjugé, vendu ! sur un seul téléphone. Des gorgées, jamais de shots, ou sans alcool. 18+.",
    "seo.board.title": "Créer un Jeopardy — ton plateau en une minute · One More",
    "seo.board.description": "Choisis jusqu’à cinq thèmes et reçois un plateau complet façon Jeopardy : 25 questions de 100 à 500, un pari caché et une finale. Gratuit, sur un seul écran.",
    "seo.quiz.title": "Quiz éclair — un quiz sur le thème de ton choix · One More",
    "seo.quiz.description": "Tape un thème et reçois un quiz de dix questions à quatre propositions, aux faits vérifiés. Tout le monde répond en même temps, contre la montre si tu veux. Gratuit.",
    "seo.connection.title": "Le point commun — trois indices, une réponse · One More",
    "seo.connection.description": "Un jeu de quiz pour tes soirées : trois indices mènent à une réponse, et chaque indice en plus coûte des points. Huit manches sur ton thème. Gratuit.",
    "seo.top10.title": "Top 10 — le quiz où la 10e place vaut le plus · One More",
    "seo.top10.description": "Un quiz animé façon pub pour vos soirées : chacun donne une réponse, puis le top 10 se dévoile de la 1re à la 10e place. La place fait le score. Sur votre thème. Gratuit.",
    "seo.year.title": "Quiz de l’année 2026 — le quiz du Nouvel An · One More",
    "seo.year.description": "Douze questions sur 2026, une par mois. Dites d’où vous venez et une partie du quiz parlera de chez vous. Facile, moyen ou difficile, sur un écran. Gratuit.",
    "seo.truth-dare.title": "Action ou vérité en ligne — du nouveau à chaque manche · One More",
    "seo.truth-dare.description": "Jouez à Action ou vérité entre amis sur un seul téléphone. Le jeu tire au sort qui joue et écrit de nouvelles actions et vérités à chaque manche. 18+.",
    "seo.likely.title": "Le plus du genre à — des questions écrites pour ta bande · One More",
    "seo.likely.description": "Des cartes « Le plus du genre à » écrites pour ta bande. Tous les prénoms sont sur chaque carte : votez, écoutez l’histoire, buvez une gorgée ou jouez sans alcool. 18+.",
    "seo.never.title": "Je n’ai jamais — de nouvelles questions pour adultes · One More",
    "seo.never.description": "De nouvelles cartes « Je n’ai jamais » pour une soirée entre amis, de tranquille à chaotique. En jeu à boire ou sans alcool, sur un seul téléphone. 18+.",
    "seo.dragon.title": "Les Dents du dragon — le jeu à boire où une dent mord · One More",
    "seo.dragon.description": "Arrachez les dents du dragon chacun votre tour. La plupart sortent sans danger, mais une mord, et qui l’a arrachée boit. Un jeu à boire rapide sur un seul téléphone. 18+.",
    "seo.midnight.title": "Jeu à boire du Nouvel An — Compte à rebours de minuit · One More",
    "seo.midnight.description": "Un jeu de réveillon pour 2 à 12 amis : souvenirs, promesses et prédictions, une carte après l’autre jusqu’à minuit. Avec ou sans alcool, sur un seul écran. 18+.",
    "seo.auction.title": "Adjugé, vendu ! — le jeu à boire où l’on devine le prix · One More",
    "seo.auction.description": "Devinez à quel prix des objets ont vraiment été vendus : l’offre la plus proche remporte le lot, la plus éloignée boit. 60 lots pour 2 à 12 amis. 18+.",
    "seo.fireworks.title": "Allume la mèche — jeu à boire du Nouvel An · One More",
    "seo.fireworks.description": "Allumez une fusée à tour de rôle : le ciel dit qui boit. Un jeu à boire tout simple pour le réveillon, de 2 à 12 amis, avec compte à rebours final. 18 ans et plus.",
    "seo.noscript": "One More fonctionne dans le navigateur et a besoin de JavaScript. Active-le pour jouer.",
    "seo.share.alt": "Quatre amis rient autour d’une table avec des cartes et un buzzer, à côté du logo One More",
    "header.home": "Accueil One More",
    "header.categories": "Catégories de jeux",
    "header.trivia": "Jeux de quiz",
    "header.party": "Jeux à boire",
    "header.resume": "Reprendre",
    "header.results": "Résultats",
    "header.language": "Langue",
    "account.signIn": "Se connecter",
    "account.create": "Créer un compte",
    "account.myGames": "Mes jeux",
    "account.openFor": "Ton profil : {email}",
    "account.title.signIn": "Garde tes jeux",
    "account.title.profile": "Ton profil",
    "account.close": "Fermer",
    "account.mode": "Se connecter ou créer un compte",
    "account.reason.save": "Connecte-toi ou crée un compte gratuit pour garder ce jeu dans ton profil.",
    "account.email": "E-mail",
    "account.password": "Mot de passe",
    "account.repeat": "Confirme le mot de passe",
    "account.showPassword": "Afficher le mot de passe",
    "account.hidePassword": "Masquer le mot de passe",
    "account.rule.length": "Au moins 8 caractères",
    "account.rule.mix": "Des lettres et au moins un chiffre",
    "account.rule.match": "Les deux mots de passe sont identiques",
    "account.rule.met": "fait",
    "account.rule.unmet": "pas encore",
    "account.signingIn": "Connexion…",
    "account.creating": "Création du compte…",
    "account.optional": "Un compte est facultatif. Il garde les jeux que tu crées, pour y rejouer sur n’importe quel appareil et les partager avec tes amis.",
    "account.privacy": "Ton e-mail sert seulement à te connecter. Tes jeux restent privés, sauf si tu partages un lien.",
    "account.confirmSent": "Presque fini : on a envoyé un lien à {email}. Ouvre-le pour confirmer ton e-mail, puis connecte-toi ici.",
    "account.toSignIn": "Me connecter plutôt",
    "account.title.password": "Choisis un nouveau mot de passe",
    "account.forgot": "Mot de passe oublié ?",
    "account.forgotHint": "Écris l’e-mail de ton compte : on t’envoie un lien pour choisir un nouveau mot de passe.",
    "account.sendLink": "Envoyer le lien",
    "account.sendingLink": "Envoi…",
    "account.linkSent": "S’il existe un compte pour {email}, un lien est en route. Regarde aussi dans les indésirables.",
    "account.linkExpired": "Ce lien a déjà servi ou a expiré. Demandes-en un nouveau.",
    "account.newPassword": "Nouveau mot de passe",
    "account.savePassword": "Enregistrer",
    "account.passwordChanged": "Ton nouveau mot de passe est enregistré et tu es connecté.",
    "account.checking": "Vérification du compte…",
    "account.signedInAs": "Compte : {email}",
    "account.savedGames": "Jeux enregistrés",
    "account.loadingGames": "Chargement de tes jeux…",
    "account.noGames": "Aucun jeu enregistré pour l’instant. Crée un jeu et touche « Enregistrer » pour le garder ici.",
    "account.retry": "Réessayer",
    "account.gameMeta": "{game} · {date}",
    "account.open": "Ouvrir",
    "account.deleteGame": "Supprimer {title}",
    "account.deleteGameQuestion": "Supprimer ce jeu pour de bon ?",
    "account.deleteGameYes": "Supprimer le jeu",
    "account.replaceQuestion": "Ton brouillon {game} n’est pas enregistré. Ouvrir ce jeu à la place ?",
    "account.replaceYes": "Ouvrir quand même",
    "account.keep": "Annuler",
    "account.signOut": "Se déconnecter",
    "account.signingOut": "Déconnexion…",
    "account.deleteAccount": "Supprimer le compte",
    "account.deleteQuestion": "Supprimer ton compte et tous les jeux qu’il contient ? C’est définitif.",
    "account.deleteYes": "Oui, supprimer",
    "account.deleting": "Suppression…",
    "account.keepAccount": "Garder mon compte",
    "account.save": "Enregistrer",
    "account.saveChanges": "Mettre à jour",
    "account.saving": "Enregistrement…",
    "account.saved": "Enregistré",
    "account.error.generic": "Un problème est survenu. Réessaie.",
    "account.error.credentials": "Cet e-mail et ce mot de passe ne correspondent à aucun compte.",
    "account.error.unconfirmed": "Confirme d’abord ton e-mail : ouvre le lien qu’on t’a envoyé.",
    "account.error.exists": "Un compte existe déjà avec cet e-mail.",
    "account.error.weak": "Choisis un mot de passe plus solide.",
    "account.error.same": "C’est déjà ton mot de passe actuel. Choisis-en un autre.",
    "account.error.email": "Vérifie l’adresse e-mail.",
    "account.error.busy": "Trop d’essais. Attends une minute et réessaie.",
    "account.error.closed": "Impossible de créer un compte pour le moment.",
    "account.error.mail": "L’e-mail n’a pas pu partir. Réessaie plus tard.",
    "account.error.full": "Ton profil contient 200 jeux. Supprimes-en un pour en garder un autre.",
    "account.error.offline": "Serveur injoignable. Vérifie ta connexion et réessaie.",
    "account.error.unreadable": "Ce jeu ne peut pas s’ouvrir dans cette version de One More.",
    "account.error.unsavable": "Ce brouillon ne peut pas encore être enregistré.",
    "account.share": "Partager le lien",
    "account.sharing": "Création du lien…",
    "account.shareGame": "Partager {title}",
    "account.shared": "Partagé",
    "account.reason.share": "Connecte-toi ou crée un compte gratuit pour garder ce jeu et obtenir un lien pour tes amis.",
    "share.label": "Lien vers ce jeu",
    "share.copy": "Copier le lien",
    "share.copied": "Copié !",
    "share.native": "Partager…",
    "share.stop": "Arrêter le partage",
    "share.done": "OK",
    "share.note": "Toute personne qui a le lien peut ouvrir ce jeu et y jouer. Tes notes restent privées.",
    "share.outdated": "Le lien montre la dernière version enregistrée. Mets à jour pour le changer.",
    "share.message": "On joue à {title} sur One More ?",
    "shared.label": "Partagé avec toi",
    "shared.open": "Ouvrir le jeu",
    "shared.loading": "Ouverture du jeu partagé…",
    "shared.missing": "Ce jeu n’est plus partagé. Demande un nouveau lien.",
    "shared.failed": "Le jeu partagé n’a pas pu être chargé. Vérifie ta connexion et rouvre le lien.",
    "shared.replaces": "{game} · remplace ton brouillon non enregistré",
    "shared.dismiss": "Fermer",
    "feedback.open": "Ton avis",
    "feedback.link": "Donner ton avis ou signaler un bug",
    "feedback.title": "Dis-nous ce que tu en penses",
    "feedback.intro": "Un bug, une idée ? Ton message arrive directement chez celles et ceux qui font One More.",
    "feedback.kind": "C’est à quel sujet ?",
    "feedback.kind.bug": "Bug",
    "feedback.kind.idea": "Idée",
    "feedback.kind.other": "Autre",
    "feedback.message.bug": "Que s’est-il passé ?",
    "feedback.message.idea": "Quelle est ton idée ?",
    "feedback.message.other": "Qu’as-tu en tête ?",
    "feedback.hint.bug": "Qu’as-tu fait, et à quoi t’attendais-tu ?",
    "feedback.hint.idea": "Qu’est-ce qui rendrait la soirée jeux meilleure ?",
    "feedback.hint.other": "Un compliment, une question, ce que tu veux.",
    "feedback.left": { one: "{count} caractère restant", other: "{count} caractères restants" },
    "feedback.contact": "E-mail",
    "feedback.contactNote": "Seulement si tu veux une réponse.",
    "feedback.attached": "Envoyé avec : la page où tu es, ta langue, la taille de l’écran et ton navigateur, pour retrouver un bug.",
    "feedback.send": "Envoyer mon avis",
    "feedback.sending": "Envoi…",
    "feedback.thanks": "Merci !",
    "feedback.thanksNote": "Ton message est bien arrivé. Il aide à rendre la prochaine soirée jeux meilleure.",
    "feedback.another": "En envoyer un autre",
    "feedback.error.busy": "Ça fait beaucoup de messages. Réessaie dans une heure.",
    "account.reason.admin": "Connecte-toi avec ton propre compte pour ouvrir l’espace admin.",
    "admin.open": "Espace admin",
    "admin.title": "Admin",
    "admin.tabs": "Parties de l’espace admin",
    "admin.tab.overview": "Vue d’ensemble",
    "admin.tab.feedback": "Avis",
    "admin.loading": "Chargement des chiffres…",
    "admin.denied": "Ce compte n’a pas d’accès admin.",
    "admin.failed": "Impossible de charger les chiffres.",
    "admin.claimed": "Tu es maintenant admin de One More. L’espace se trouve désormais sous ton profil.",
    "admin.claimFailed": "Ce lien admin a déjà servi ou a expiré : rien n’a changé.",
    "admin.period": "Période",
    "admin.days": { one: "{count} jour", other: "{count} jours" },
    "admin.visitors": "Visiteurs",
    "admin.visitorsNote": "Chacun compté une fois par jour",
    "admin.visits": "Visites",
    "admin.started": "Parties lancées",
    "admin.finished": "Parties terminées",
    "admin.finishedShare": "{share} des parties lancées",
    "admin.before": "par rapport aux {count} jours d’avant",
    "admin.new": "Rien d’antérieur à comparer",
    "admin.chart": "Visites par jour",
    "admin.chartLabel": "Visites par jour. Les flèches du clavier lisent un jour à la fois.",
    "admin.today": "aujourd’hui, pour l’instant",
    "admin.asTable": "Afficher en tableau",
    "admin.asChart": "Afficher en courbe",
    "admin.day": "Jour",
    "admin.funnel": "Jusqu’où vont les visites",
    "admin.funnel.visited": "Ont ouvert le site",
    "admin.funnel.opened": "Ont ouvert un jeu",
    "admin.funnel.played": "Ont joué une partie",
    "admin.funnel.finished": "Ont fini une partie",
    "admin.games": "Jeux",
    "admin.game": "Jeu",
    "admin.col.opened": "Ouverts",
    "admin.col.started": "Lancés",
    "admin.col.finished": "Finis",
    "admin.sources": "D’où viennent les visites",
    "admin.direct": "Direct ou inconnu",
    "admin.devices": "Appareils",
    "admin.device.phone": "Téléphone",
    "admin.device.tablet": "Tablette",
    "admin.device.desktop": "Ordinateur",
    "admin.languages": "Langues",
    "admin.countries": "Pays",
    "admin.written": "Jeux écrits",
    "admin.written.ai": "À partir d’un thème",
    "admin.written.surprise": "Surprends-moi",
    "admin.written.library": "Un jeu tout prêt à la place",
    "admin.written.failed": "Échecs",
    "admin.actions": "Il s’est aussi passé",
    "admin.action.again": "Rejouer",
    "admin.action.save": "Jeux enregistrés",
    "admin.action.share": "Liens partagés",
    "admin.action.shared_open": "Jeux partagés ouverts",
    "admin.action.signup": "Comptes créés",
    "admin.action.language": "Changements de langue",
    "admin.action.feedback": "Avis envoyés",
    "admin.errors": "Erreurs dans les navigateurs des visiteurs",
    "admin.noErrors": "Aucune erreur signalée sur cette période.",
    "admin.none": "Rien pour l’instant.",
    "admin.empty": "Rien n’a encore été compté sur cette période. Les chiffres arrivent avec les visites.",
    "admin.privacy": "Compté sans cookies ni comptes : un visiteur est un numéro qui dure une journée. Les visites depuis cet appareil ne comptent pas, puisque ce sont les tiennes.",
    "admin.place.home": "Accueil",
    "admin.place.installed": "Appli sur l’écran d’accueil",
    "admin.feedback.filter": "Quels messages",
    "admin.feedback.open": "Ouverts",
    "admin.feedback.done": "Traités",
    "admin.feedback.empty.open": "Aucun message ouvert. Ils arrivent par la bulle dans le coin de l’accueil.",
    "admin.feedback.empty.done": "Rien n’est encore marqué comme traité.",
    "admin.feedback.loading": "Chargement des messages…",
    "admin.feedback.markDone": "Marquer comme traité",
    "admin.feedback.reopen": "Rouvrir",
    "admin.feedback.delete": "Supprimer le message",
    "admin.feedback.deleteQuestion": "Supprimer ce message pour de bon ?",
    "admin.feedback.noContact": "Pas d’adresse indiquée",
    "admin.feedback.errors": "Erreurs sur son écran juste avant",
    "common.back": "← Retour",
    "common.allGames": "← Tous les jeux",
    "common.players": "Joueurs",
    "stepper.less": "Diminuer",
    "stepper.more": "Augmenter",
    "common.playerCount": "{count} joueurs",
    "common.optional": "Facultatif",
    "common.vibe": "Ambiance",
    "common.surprise": "Surprends-moi",
    "common.playAgain": "Rejouer",
    "common.pickAnother": "Choisir un autre jeu",
    "common.whoIsPlaying": "Qui joue ?",
    "common.rules": "Règles du jeu",
    "common.roundOf": "Manche {number} sur {total}",
    "common.labelled": "{label} : {value}",
    "journey.label": "Étapes du jeu",
    "journey.make": "Personnaliser",
    "journey.teams": "Les joueurs",
    "journey.play": "Jouer ensemble",
    "vibe.easy": "Tranquille",
    "vibe.mixed": "Espiègle",
    "vibe.hard": "Chaotique",
    "vibe.naughty": "Coquin",
    "vibe.naughty.hint": "Réservé aux adultes, 18+ : sexe, fantasmes et confessions. Personne n’est obligé de répondre, chaque carte peut être passée.",
    "difficulty.easy": "Facile",
    "difficulty.mixed": "Moyenne",
    "difficulty.hard": "Difficile",
    "difficulty.hint.easy": "Niveau famille : des questions à la portée de tous.",
    "difficulty.hint.mixed": "Niveau quiz de bar : tout le monde joue à armes égales.",
    "difficulty.hint.hard": "Niveau expert : il va falloir se creuser la tête.",
    "format.truth-dare.name": "Action ou vérité",
    "format.truth-dare.tagline": "Un ami. Deux choix.",
    "format.board.name": "Jeopardy",
    "format.board.tagline": "Une catégorie. Des points en jeu.",
    "format.board.rules": "Chacun son tour : choisissez une catégorie et une valeur, puis répondez à voix haute. Révélez la réponse : juste, on gagne les points ; raté, rien. Puis c’est au joueur suivant.",
    "format.board.rulesExtra": "Une case cache un pari, et la partie s’achève par une finale où chacun mise sur une dernière question.",
    "format.quiz.name": "Quiz éclair",
    "format.quiz.tagline": "Un duel de neurones express.",
    "format.quiz.rules": "Lisez la question et ses quatre propositions. Chacun choisit une lettre et tous l’annoncent en même temps. Révélez la réponse et cochez tous ceux qui ont trouvé : 100 points chacun.",
    "format.connection.name": "Le point commun",
    "format.connection.tagline": "Trois indices. Une réponse.",
    "format.connection.rules": "Laissez tout le monde deviner après chaque indice ; chaque indice supplémentaire coûte 100 points. Révélez ensuite la réponse et cochez tous ceux qui ont trouvé.",
    "format.top10.name": "Top 10",
    "format.top10.tagline": "Dix réponses. Visez la dixième.",
    "format.top10.rules": "Lisez la question, puis chacun donne une réponse à voix haute. Dévoilez la liste, puis touchez la réponse de chaque joueur. La place fait le score : la 1re vaut 1 point, la 10e en vaut 10, et une réponse hors liste ne rapporte rien.",
    "format.year.name": "Quiz de l’année",
    "format.year.tagline": "2026 en douze questions.",
    "format.year.rules": "Douze questions, une pour chaque mois de 2026. Lisez la question et ses quatre propositions. Chacun choisit une lettre et tous l’annoncent en même temps. Révélez la réponse, lisez la suite de l’histoire et cochez tous ceux qui ont trouvé. Plus la question est difficile, plus elle rapporte : 100, 200 ou 300 points.",
    "format.year.rules.flat": "Douze questions, une pour chaque mois de 2026. Lisez la question et ses quatre propositions. Chacun choisit une lettre et tous l’annoncent en même temps. Révélez la réponse, lisez la suite de l’histoire et cochez tous ceux qui ont trouvé : 100 points chacun.",
    "format.likely.name": "Le plus du genre à",
    "format.likely.tagline": "On tranche au vote.",
    "format.likely.rules": "Tous les prénoms sont sur chaque carte : votez pour la personne à qui elle va le mieux. La personne désignée raconte l’anecdote, et boit si la table boit. Chaque carte peut être passée.",
    "format.never.name": "Je n’ai jamais",
    "format.never.tagline": "Ça sent l’anecdote.",
    "format.never.rules": "Lisez les cartes à tour de rôle. Si vous l’avez déjà fait, vous buvez, ou vous baissez un doigt si c’est une soirée à sec. Si personne ne l’a fait, c’est la personne qui lit qui boit. Racontez l’anecdote si ça vous dit.",
    "home.hero.line1": "Juste une",
    "home.hero.line2": "dernière.",
    "home.hero.intro": "Tes amis. Vos blagues. Ton jeu.",
    "home.gallery": "Choisir un jeu",
    "home.heading.all": "On joue à quoi ?",
    "home.heading.party": "Un petit air de fête.",
    "home.heading.trivia": "Un duel de neurones bon enfant.",
    "home.showAll": "Tous les jeux",
    "home.resume.live": "Partie en cours",
    "home.resume.done": "Partie terminée",
    "home.group.party": "Sans alcool aussi · 18+",
    "home.newYear": "Spécial Nouvel An",
    "home.make": "Créer un jeu",
    "home.makeGame": "Créer un jeu : {game}",
    "promo.year.title": "Déjà essayé notre quiz du Nouvel An ?",
    "promo.try": "Voir le quiz",
    "promo.later": "Plus tard",
    "promo.close": "Fermer",
    "replace.question": "Lancer une nouvelle partie ?",
    "replace.explain": "Une partie est encore en cours. Elle s’arrête dès que la nouvelle commence, sans reprise possible.",
    "replace.start": "Nouvelle partie",
    "replace.keep": "Garder ma partie",
    "lost.heading": "Une autre partie a commencé",
    "lost.replaced": "{game} a été remplacée par une partie plus récente sur cet appareil et ne peut pas continuer ici. La nouvelle partie n’a pas été modifiée.",
    "lost.gone": "Cette partie n’est plus enregistrée sur cet appareil.",
    "lost.now": "Sur la table maintenant : {game}",
    "lost.resume": "Reprendre la partie en cours",
    "lost.back": "Retour aux jeux",
    "crash.heading": "Ça n’a pas marché",
    "crash.text": "Un problème est survenu sur cette page. Vos parties sont toujours enregistrées sur cet appareil.",
    "setup.heading": "Qui joue ?",
    "setup.intro": "Indiquez combien vous êtes, puis donnez un nom à chacun.",
    "setup.form": "Les joueurs",
    "setup.playerNames": "Noms des joueurs",
    "setup.addTeam": "+ Un joueur",
    "setup.remove": "Retirer",
    "setup.removePlayer": "Retirer le joueur {number}",
    "setup.distinct": "Donnez un nom différent à chaque joueur.",
    "setup.named": "Donnez un nom à chaque joueur.",
    "setup.full": "{count} joueurs, c’est le maximum pour une partie.",
    "setup.useFriends": "Reprendre {names}",
    "setup.friendsMore": "{count} autres",
    "setup.useFriends.hint": "Les noms de votre liste d’amis sur cet appareil.",
    "drinks.amount.dry": "Sans gorgée",
    "drinks.amount.aperitif": "1 gorgée",
    "drinks.amount.house": "2 gorgées",
    "drinks.amount.last": "3 gorgées",
    "drinks.dragon.dry": "Sans gorgée. Vous pouvez quand même ajouter un gage.",
    "drinks.dragon.aperitif": "Une gorgée par morsure.",
    "drinks.dragon.house": "Deux gorgées par morsure.",
    "drinks.dragon.last": "Trois gorgées par morsure.",
    "drinks.fireworks.dry": "Sans alcool : la personne touchée crie « Bonne année ! »",
    "drinks.fireworks.aperitif": "Une gorgée par fusée.",
    "drinks.fireworks.house": "Deux gorgées par fusée.",
    "drinks.fireworks.last": "Trois gorgées par fusée.",
    "drinks.fireworks.note": "On boit une gorgée de ce qu’on a dans son verre, et l’eau compte toujours. On peut toujours passer. Réservé aux adultes en âge de boire de l’alcool.",
    "vibe.sample.likely.easy": "Par exemple : qui serait le plus du genre à rentrer avant le dessert ?",
    "vibe.sample.likely.mixed": "Par exemple : qui serait le plus du genre à filer sans dire au revoir ?",
    "vibe.sample.likely.hard": "Par exemple : qui serait le plus du genre à quitter sa propre fête et à écrire « C’était comment ? » depuis son lit ?",
    "vibe.sample.never.easy": "Par exemple : je n’ai jamais fredonné une chanson que je ne connaissais pas",
    "vibe.sample.never.mixed": "Par exemple : je n’ai jamais quitté une soirée sans dire au revoir",
    "vibe.sample.never.hard": "Par exemple : je n’ai jamais quitté ma propre fête pour écrire « C’était comment ? » depuis mon lit",
    "setup.penalty": "Les erreurs coûtent des points",
    "setup.penaltyHint": "Une mauvaise réponse coûte la valeur de la question.",
    "setup.timers": "Jouer contre la montre",
    "setup.timersHint": "Le temps de lire la question, puis dix secondes pour répondre.",
    "setup.timersHint.quiz": "Le temps de lire la question, puis dix secondes pour choisir.",
    "setup.timersHint.connection": "Le temps de lire chaque indice, puis dix secondes pour deviner.",
    "setup.start": "Lancer la partie",
    "roster.label": "Prénoms des amis",
    "roster.placeholder": "Camille, Hugo, Inès",
    "roster.help": "Sépare les prénoms par des virgules ou des retours à la ligne. La liste reste sur cet appareil.",
    "roster.player": "Joueur {number}",
    "roster.error.few": "Saisis au moins deux prénoms, ou laisse la liste vide.",
    "roster.error.many": "24 prénoms maximum.",
    "roster.error.long": "24 caractères maximum par prénom.",
    "roster.error.duplicate": "Donne à chacun un prénom ou un surnom différent.",
    "editor.intro.party": "Ajoute tes amis, choisis une ambiance et crée des cartes sur mesure pour ta bande.",
    "editor.intro.trivia": "Fais-en un jeu à l’image de ta bande. Relis les questions avant de jouer.",
    "editor.details": "Détails du jeu",
    "editor.legend.party": "À ta sauce",
    "editor.legend.trivia": "Ça parle de quoi ?",
    "editor.theme": "Thème",
    "editor.themePlaceholder": "Nos galères de road trip ou nos années de coloc",
    "editor.defaultTheme": "Soirée jeux entre amis",
    "editor.topic": "Sujet",
    "editor.topicPlaceholder": "Les films des années 90, notre dernier voyage entre amis, ou un peu des deux",
    "editor.topics": "Sujets",
    "editor.topicCount": "{count} sur {max}",
    "editor.topicsHint": "Choisis-en jusqu’à cinq. Les cinq catégories se répartissent entre eux.",
    "editor.needsTopic.board": "Choisis au moins un thème, ou laisse « Surprends-moi » choisir.",
    "editor.needsTopic.text": "Écris d’abord un thème, ou laisse « Surprends-moi » choisir.",
    "editor.topicsFull": "Cinq choisis, le plateau est complet. Touche-en un pour le remplacer.",
    "editor.topicOwn": "Ton propre sujet",
    "editor.topicOwnPlaceholder": "Ex. notre dernier voyage",
    "editor.topicAdd": "Ajouter",
    "editor.topicRemove": "Retirer {topic}",
    "editor.difficulty": "Difficulté",
    "editor.notes": "Anecdotes ou blagues entre nous",
    "editor.notesPlaceholder.party": "Dans notre bande, on emporte toujours beaucoup trop de choses à grignoter.",
    "editor.notesPlaceholder.trivia": "Thomas a commandé cinq desserts pendant notre voyage à Lisbonne.",
    "editor.notesHint": "Une par ligne, c’est l’idéal. On en glisse quelques-unes, une fois chacune au plus, pour que le jeu reste varié.",
    "editor.creating": "Création de ton jeu…",
    "editor.newDraft": "Créer un nouveau brouillon",
    "editor.createDeck": "Créer les cartes",
    "editor.createGame": "Créer le jeu",
    "editor.picking": "On te pioche un jeu…",
    "editor.replaceQuestion": "Remplacer le brouillon en cours ?",
    "editor.replaceDraft": "Oui, remplacer",
    "editor.keepDraft": "Non, le garder",
    "editor.draft": "Brouillon du jeu",
    "editor.reviewDeck": "Relis tes cartes",
    "editor.reviewGame": "Relis ton jeu",
    "editor.preview": "Aperçu du jeu",
    "editor.playDeck": "C’est parti →",
    "editor.toTeams": "Les joueurs →",
    "editor.summary.board": "5 catégories · 25 questions · une finale",
    "editor.summary.quiz": "10 questions · 4 propositions chacune",
    "editor.summary.connection": "8 manches · 3 indices chacune",
    "editor.summary.top10": {"one": "{count} question · 10 réponses", "other": "{count} questions · 10 réponses chacune"},
    "editor.summary.year": "12 questions · de janvier à décembre 2026",
    "editor.questions": "Nombre de questions",
    "editor.list.source": "Source du classement",
    "editor.list.sourcePlaceholder": "Estimations de l’ONU, 2024",
    "editor.list.answers": "La liste, de la 1re à la 10e place",
    "editor.list.place": "Place n° {number}",
    "editor.list.outside": "Juste hors de la liste",
    "editor.list.outsideHint": "Les places 11 à 13 s’affichent après la révélation, pour voir à quel point c’était juste. Elles ne rapportent rien.",
    "editor.list.check": "Les classements changent et l’IA peut se tromper. Vérifiez une liste qui compte avant de jouer.",
    "editor.topicPlaceholder.top10": "Football, Europe, musique des années 90, ou un peu de tout",
    "editor.notesPlaceholder.top10": "On suit tous la Formule 1, et deux d’entre nous sont de Lyon.",
    "editor.notesHint.top10": "Une liste est toujours un vrai classement, jamais sur votre groupe. Une anecdote peut décider du sujet d’une des listes.",
    "editor.summary.party": "{count} cartes · Peu importe la boisson",
    "editor.previewNote": "Ton brouillon apparaîtra ici. Tu pourras modifier chaque question et chaque réponse avant de jouer.",
    "editor.writingGame": "On écrit ton jeu…",
    "editor.writingBoard": "On écrit 25 questions et une finale…",
    "editor.writingItem": "On t’en écrit une autre…",
    "editor.title": "Titre du jeu",
    "editor.category": "Catégorie {number}",
    "editor.categoryName": "Nom de la catégorie",
    "editor.finalCategory": "Catégorie de la finale",
    "editor.tile": "{category}, {points} points",
    "editor.cardPrompt": "Texte de la carte",
    "editor.clue": "Indice {number}",
    "editor.connection": "Point commun",
    "editor.question": "Question",
    "editor.answer": "Réponse",
    "editor.choice": "Proposition {letter}",
    "editor.correct": "Bonne réponse",
    "editor.instructionPlaceholder": "Plus difficile, ou sous un autre angle",
    "editor.rewriting": "Réécriture…",
    "editor.notReady.party": "Ajoute un titre et vérifie que chaque carte a un texte différent.",
    "editor.notReady.trivia": "Remplis tous les champs et veille à ce que les noms de catégories, les indices et les propositions soient tous différents.",
    "editor.unfinished": {
      "one": "{count} n’est pas encore terminé, marqué en rouge.",
      "other": "{count} ne sont pas encore terminés, marqués en rouge."
    },
    "editor.unfinished.show": "Voir",
    "editor.repeats": {
      "one": "{count} réponse revient deux fois, en rouge.",
      "other": "{count} réponses reviennent deux fois, en rouge."
    },
    "editor.repeats.fixing": "Remplacement des réponses en double…",
    "editor.repeat.same": "Réponse déjà donnée : {place}.",
    "editor.repeat.show": "Voir l’autre",
    "editor.repeat.title": "Remplacée par une nouvelle",
    "editor.repeat.swapped": "« {answer} » était déjà une réponse de la partie.",
    "editor.repeats.top10": {"one": "{count} question reprend le classement d’une autre, marquée en rouge.", "other": "{count} questions reprennent le classement d’une autre, marquées en rouge."},
    "editor.repeats.fixing.top10": "Remplacement du classement en double…",
    "editor.repeat.same.top10": "Même classement : {place}.",
    "editor.repeat.swapped.top10": "Une autre question demandait déjà ce classement.",
    "editor.notice.ready": "Ton brouillon est prêt à être relu.",
    "editor.notice.shuffled": "Un paquet de cartes bien mélangé est prêt à être relu.",
    "editor.notice.library": "Un jeu de difficulté variée, tiré de notre réserve de questions, est prêt.",
    "editor.error.card": "Cette carte n’a pas pu être utilisée. Demande-en une autre.",
    "editor.error.item": "Le nouvel élément était incomplet. Réessaie.",
    "editor.error.draft": "Le brouillon était incomplet. Réessaie.",
    "editor.error.offline": "La création de jeux est indisponible pour le moment. Réessaie ou touche « Surprends-moi ».",
    "editor.facts.checking": "Vérification des faits…",
    "editor.facts.skip": "Passer la vérification",
    "editor.facts.checked": "Faits vérifiés.",
    "editor.facts.clean": "Rien à corriger.",
    "editor.facts.fixed": { one: "{count} correction, signalée par un point vert.", other: "{count} corrections, signalées par un point vert." },
    "editor.facts.doubts": { one: "{count} élément mérite un second regard, signalé en orange.", other: "{count} éléments méritent un second regard, signalés en orange." },
    "editor.facts.partial": "Une partie du jeu n’a pas pu être vérifiée.",
    "editor.facts.failed": "Les faits n’ont pas pu être vérifiés cette fois. Jette un œil aux réponses avant de jouer.",
    "editor.facts.corrected": "Corrigé par la vérification",
    "editor.facts.unsure": "Mérite un second regard",
    "editor.facts.restore": "Remettre l’original",
    "topic.history": "Histoire",
    "topic.science": "Sciences",
    "topic.pop-culture": "Pop culture",
    "topic.geography": "Géographie",
    "topic.sports": "Sport",
    "topic.movies": "Cinéma et séries",
    "topic.music": "Musique",
    "topic.literature": "Livres",
    "topic.technology": "Technologie",
    "topic.food": "Gastronomie",
    "kind.question.choose": "Choisir une question à modifier",
    "kind.question.numbered": "question {number}",
    "kind.question.different": "Envie d’une autre question ?",
    "kind.question.rewrite": "Réécrire la question",
    "kind.question.replaced": "Question remplacée. Tes autres modifications sont conservées.",
    "kind.question.first": "Première question →",
    "kind.question.next": "Question suivante →",
    "kind.round.choose": "Choisir une manche à modifier",
    "kind.round.numbered": "manche {number}",
    "kind.round.different": "Envie d’une autre manche ?",
    "kind.round.rewrite": "Réécrire la manche",
    "kind.round.replaced": "Manche remplacée. Tes autres modifications sont conservées.",
    "kind.round.first": "Première manche →",
    "kind.round.next": "Manche suivante →",
    "kind.card.choose": "Choisir une carte à modifier",
    "kind.card.numbered": "carte {number}",
    "kind.card.different": "Envie d’une autre carte ?",
    "kind.card.rewrite": "Réécrire la carte",
    "kind.card.replaced": "Carte remplacée. Tes autres modifications sont conservées.",
    "error.body": "La demande de jeu est invalide ou trop volumineuse.",
    "error.settings": "Vérifie le sujet et les réglages du jeu, puis réessaie.",
    "error.replace": "Choisis une question ou une manche à remplacer.",
    "error.key": "L’IA a besoin d’une clé API OpenAI sur le serveur. « Surprends-moi » marche quand même.",
    "error.busy": "L’IA est occupée ou a atteint sa limite. Réessaie dans un instant.",
    "error.unavailable": "L’IA est indisponible pour le moment. Réessaie ou touche « Surprends-moi ».",
    "error.unfinished": "L’IA n’a pas pu terminer ce jeu. Change de sujet ou réessaie.",
    "error.variety": "Les cartes manquent encore de variété. Réessaie pour obtenir un mélange plus varié.",
    "error.card": "Cette carte n’a pas pu être utilisée. Demande-en une autre.",
    "error.incomplete-item": "L’IA a renvoyé un remplacement incomplet. Réessaie.",
    "error.repeat": "La nouvelle question reprend une réponse déjà dans la partie. Réessaie.",
    "error.incomplete-game": "L’IA a renvoyé un jeu incomplet. Réessaie pour obtenir un nouveau brouillon.",
    "error.timeout": "L’IA a mis trop de temps à répondre. Réessaie ou touche « Surprends-moi ».",
    "error.failed": "La génération par l’IA a échoué. Réessaie ou touche « Surprends-moi ».",
    "play.scores": "Scores",
    "play.pts": "pts",
    "play.pointCount": "{points} pts",
    "play.points": "{points} points",
    "play.swipe": "Faites défiler pour voir tout le monde",
    "play.progress": "{done} sur {total} jouées",
    "play.undo": "Annuler le dernier tour",
    "play.fullscreen": "Plein écran",
    "play.exitFullscreen": "Quitter le plein écran",
    "play.fullscreenError": "Utilisez la commande plein écran de votre navigateur pour occuper tout l’écran.",
    "play.finalScores": "{title} · Scores finaux",
    "play.wins": "Victoire pour {team} !",
    "play.tie": "Égalité !",
    "play.questionOf": "Question {number} sur {total}",
    "play.connectionQuestion": "Quel est le point commun ?",
    "play.connection": "Point commun",
    "play.answer": "Réponse",
    "play.story": "L’histoire",
    "play.whoRight": "Qui a trouvé ?",
    "play.tickHint": "Cochez-les tous · {points} points chacun",
    "play.nobody": "Aucun point · {next}",
    "play.toResults": "Voir les résultats →",
    "play.backToBoard": "Retour au tableau",
    "play.reveal": "Révéler la réponse",
    "play.nextClue": "Indice suivant",
    "play.skip": "Passer",
    "play.tile": "{category}, {points} points",
    "play.tilePlayed": "{category}, {points} points, déjà jouée",
    "play.picksFirst": "{team} choisit en premier",
    "play.picks": "{team} choisit la prochaine case",
    "play.tileTaken": "{category}, {points} points, remportée par {team}",
    "top10.reveal": "Tout dévoiler",
    "top10.next": "Question suivante →",
    "top10.previous": "Question précédente",
    "top10.undo": "Annuler le dernier score",
    "top10.hint.ask": "Donnez tous votre réponse à voix haute. Visez la 10e.",
    "top10.hint.full": "Touchez la réponse de chaque joueur. Sa place fait ses points.",
    "top10.place.hidden": "Place {place}, pas encore dévoilée",
    "top10.place.open": "Place {place} : {answer}",
    "top10.place.held": "Place {place} : {answer}. Citée par {teams}",
    "top10.outside": "Juste derrière",
    "top10.source": "Source : {source}",
    "top10.award.ask": "Qu’a répondu {team} ?",
    "top10.award.how": "Touchez la réponse dans la liste.",
    "top10.award.done": "Tout le monde a une réponse.",
    "top10.award.change": "Touchez un joueur pour corriger.",
    "top10.award.miss": "Hors liste",
    "top10.award.waiting": "{team} : pas encore de réponse",
    "top10.award.placed": "{team} : place {place}",
    "top10.award.missed": "{team} : hors liste",
    "top10.perQuestion": "Points question par question",
    "top10.noPoints": "Personne n’a marqué",
    "top10.noPointsHint": "Aucune réponse n’était dans la liste. On rejoue ?",
    "top10.backToLast": "← Retour à la dernière question",
    "sound.mute": "Couper les sons",
    "sound.unmute": "Activer les sons",
    "turn.answer": "{team}, ta réponse ?",
    "turn.hint": "Dis-la à voix haute, puis révélez la réponse.",
    "turn.timeUp": "Temps écoulé, {team} !",
    "turn.timeUpHint": "Révélez la réponse. À vous de dire si elle est arrivée à temps.",
    "turn.result": "Bonne réponse pour {team} ?",
    "turn.right": "Juste · +{points}",
    "turn.wrong": "Raté",
    "turn.wrongPenalty": "Raté · −{points}",
    "turn.everyone": "À vous tous, vos réponses ?",
    "turn.everyoneHint": "Choisissez une lettre, puis dites-la tous ensemble.",
    "turn.guess": "À vous tous, une idée ?",
    "turn.guessHint": "Devinez à voix haute, ou attendez l’indice suivant.",
    "turn.timeUpAll": "Temps écoulé !",
    "turn.timeUpClue": "Montrez l’indice suivant, ou révélez la réponse.",
    "bet.name": "Pari caché",
    "bet.heading": "Vous avez trouvé le pari caché !",
    "bet.intro": "Seul le joueur qui a choisi cette case joue. Misez d’abord, puis découvrez la question.",
    "bet.limit": "Misez jusqu’à {points} points.",
    "bet.amount": "Mise pour {team}",
    "bet.less": "Miser 100 de moins",
    "bet.more": "Miser 100 de plus",
    "bet.allIn": "Tout miser",
    "bet.lock": "Miser {points}",
    "bet.locked": "{team} : mise de {points}",
    "bet.lockedHint": "Mise gagnée si c’est juste, perdue sinon.",
    "bet.change": "Changer la mise",
    "final.name": "Finale",
    "final.context": "Finale · {category}",
    "final.hint": "Avant la question, chacun note sa mise, sans dépasser son score.",
    "final.play": "Jouer la finale",
    "final.playEarly": "Jouer la finale maintenant",
    "final.secondsLeft": {
      "one": "Encore {count} seconde",
      "other": "Encore {count} secondes"
    },
    "final.timeUp": "Temps écoulé !",
    "final.bets": "Qu’a misé chaque joueur, et a-t-il bien répondu ?",
    "final.right": "Juste",
    "final.wrong": "Raté",
    "final.noBet": "Rien à miser",
    "final.nothing": "Personne n’a de points à miser : les scores ne bougent pas.",
    "final.apply": "Voir les scores finaux",
    "party.previous": "← Carte précédente",
    "party.cardOf": "Carte {number} sur {total}",
    "party.reads": "{name} lit la carte",
    "party.vote": "Votez à voix haute, puis touchez le prénom choisi par le groupe.",
    "party.finish": "Terminer le paquet",
    "party.next": "Carte suivante →",
    "party.done": "C’était la dernière carte",
    "party.played": "{count} cartes jouées.",

    // How much the table drinks, and the twists on the cards
    "drinks.heading": "On a soif à quel point ?",
    "drinks.level.dry": "Soirée à sec",
    "drinks.level.aperitif": "Apéro",
    "drinks.level.house": "Cuvée maison",
    "drinks.level.last": "Dernière tournée",
    "drinks.hint.dry": "Ni gorgées ni twists, juste les cartes.",
    "drinks.hint.aperitif": "Une gorgée à la fois.",
    "drinks.hint.house": "Deux gorgées, et un twist un peu plus souvent.",
    "drinks.hint.last": "Trois gorgées, et une carte peut vider un verre.",
    "drinks.note": "On boit une gorgée de ce qu’on a dans son verre, et l’eau compte toujours. Chaque carte peut être passée. Réservé aux adultes en âge de boire de l’alcool.",
    "drinks.change": "Niveau de soif",
    "drinks.never": { one: "Déjà fait ? Bois {count} gorgée. Si personne ne l’a fait, c’est {reader} qui boit.", other: "Déjà fait ? Bois {count} gorgées. Si personne ne l’a fait, c’est {reader} qui boit." },
    "drinks.never.dry": "Déjà fait ? Baisse un doigt, et raconte si ça te dit.",
    "drinks.likely": { one: "{name} boit {count} gorgée, puis raconte l’anecdote.", other: "{name} boit {count} gorgées, puis raconte l’anecdote." },
    "drinks.likely.dry": "{name} raconte l’anecdote, ou passe.",
    "drinks.truthDare": { one: "Fais-le et distribue {count} gorgée. Si tu passes, c’est toi qui la bois.", other: "Fais-le et distribue {count} gorgées. Si tu passes, c’est toi qui les bois." },
    "drinks.truthDare.dry": "Fais-le ou passe. On ne boit pas ce soir.",
    "drinks.hotSeat": {
      "one": "Réponds à tout et distribue {count} gorgée. Si tu en sautes une, c’est toi qui la bois.",
      "other": "Réponds à tout et distribue {count} gorgées. Si tu en sautes une, c’est toi qui les bois."
    },
    "drinks.hotSeat.dry": "Réponds à ce que tu veux, et saute le reste.",
    "drinks.footer": "Toute boisson compte, l’eau aussi. On peut toujours passer.",
    "drinks.footer.dry": "On ne boit pas ce soir. On peut toujours passer.",
    "twist.label": "Twist",
    "twist.cheers.name": "Santé !",
    "twist.cheers.text": "On lève les verres. Tout le monde boit une gorgée.",
    "twist.give.name": "Distribution",
    "twist.give.text": { one: "{reader} offre {count} gorgée à la personne de son choix.", other: "{reader} distribue {count} gorgées, à une personne ou à plusieurs." },
    "twist.buddy.name": "Partenaire de verre",
    "twist.buddy.text": "{reader} choisit un partenaire. Pendant les trois prochaines cartes, quand l’un boit, l’autre aussi.",
    "twist.rule.name": "Règle maison",
    "twist.rule.text": "{reader} invente une règle pour les trois prochaines cartes. Qui l’enfreint boit une gorgée.",
    "twist.categories.name": "Catégories",
    "twist.categories.text": "{reader} annonce une catégorie. Chacun son tour, on cite quelque chose qui en fait partie. Le premier qui sèche boit une gorgée.",
    "twist.table.name": "Mains à plat",
    "twist.table.text": "Le dernier à toucher la table boit une gorgée.",
    "twist.water.name": "Tournée d’eau",
    "twist.water.text": "Tout le monde boit une bonne gorgée d’eau. Oui, de l’eau.",
    "twist.finish.name": "Cul sec",
    "twist.finish.text": "{reader} finit ce qui reste dans son verre, quoi que ce soit. Ou passe.",
    "rules.inForce": "Toujours en vigueur",
    "rules.buddy": { one: "{reader} a un partenaire de verre · encore {count} carte", other: "{reader} a un partenaire de verre · encore {count} cartes" },
    "rules.rule": { one: "Règle maison ({reader}) · encore {count} carte", other: "Règle maison ({reader}) · encore {count} cartes" },
    "truthDare.truth": "Vérité",
    "truthDare.dare": "Action",
    "truthDare.intro.custom": "Donne-nous l’ambiance de ta bande et quelques-unes de ses histoires. On se charge de désigner qui commence.",
    "truthDare.setup": "Réglages d’Action ou vérité",
    "truthDare.rounds": "Manches",
    "truthDare.roundsHint.even": {
      "one": "Une manche, c’est le tour d’un ami : chacun joue {count} fois.",
      "other": "Une manche, c’est le tour d’un ami : chacun joue {count} fois."
    },
    "truthDare.roundsHint.short": {
      "one": "Une manche, c’est le tour d’un ami : {count} ami ne jouera pas. Ajoutez une manche.",
      "other": "Une manche, c’est le tour d’un ami : {count} amis ne joueront pas. Ajoutez des manches."
    },
    "truthDare.roundsHint.uneven": "Une manche, c’est le tour d’un ami : chacun joue {low} ou {high} fois.",
    "truthDare.lore": "Blagues et histoires de la bande",
    "truthDare.lorePlaceholder": "La valise spéciale grignotage d’urgence de notre voyage, ou la chanson qu’on choisit toujours au karaoké.",
    "truthDare.loreHint": "Une par ligne, c’est l’idéal. On en glisse une de temps en temps, jamais à chaque tour.",
    "truthDare.pickFriend": "Choisir un ami →",
    "truthDare.rulesHeading": "Un ami par manche",
    "truthDare.rules": "Le jeu tire un ami au hasard à chaque manche, et tout le monde passe une fois avant que quelqu’un repasse. L’ami d’avant pose la question. Deux vérités de suite, et la suivante sera une action. Gare aux twists : En duo, Sur la sellette, La table décide et À toi de choisir.",
    "truthDare.rulesNote": "Tu le fais : tu distribues des gorgées. Tu passes : c’est toi qui les bois. En soirée à sec, on joue juste les cartes.",
    "truthDare.fallback": "Pour ce tour, voici une carte toute prête.",
    "truthDare.choose": "Choisir Action ou Vérité",
    "truthDare.writing.truth": "On te prépare une vérité…",
    "truthDare.writing.dare": "On te prépare une action…",
    "truthDare.rewriting.truth": "On cherche une autre vérité…",
    "truthDare.rewriting.dare": "On cherche une autre action…",
    "truthDare.reroll": "Une autre",
    "truthDare.finish": "Terminer la partie",
    "truthDare.next": "Tour suivant →",
    "truthDare.pass": "Passer ce tour",
    "truthDare.done": "Clap de fin",
    "truthDare.roundsPlayed": {
      "one": "{count} manche",
      "other": "{count} manches"
    },
    "truthDare.asks": "{name} demande",
    "truthDare.yourTurn": "{name}, action ou vérité ?",
    "truthDare.hotSeat": "{name}, tu es sur la sellette.",
    "truthDare.shuffling": "À qui le tour…",
    "truthDare.truthLocked": "Deux vérités de suite. Cette fois, c’est une action.",
    "truthDare.whoNext": "À toi de choisir : qui joue ensuite ?",
    "truthDare.whoNextHint": "Seulement les amis qui n’ont pas encore joué ce tour-ci.",
    "truthDare.tally.truth": {
      "one": "vérité",
      "other": "vérités"
    },
    "truthDare.tally.dare": {
      "one": "action",
      "other": "actions"
    },
    "truthDare.tally.hotseat": {
      "one": "sellette",
      "other": "sellettes"
    },
    "truthDare.tally.pass": {
      "one": "passe",
      "other": "passes"
    },
    "truthDare.bravest": "Le plus d’audace ce soir : {name}",
    "truthDare.twist.double.name": "En duo",
    "truthDare.twist.double.text": "Quoi qu’il arrive, {asker} le fait aussi.",
    "truthDare.twist.table.name": "La table décide",
    "truthDare.twist.table.text": "Cette fois, {name} ne choisit pas. Les autres décident : action ou vérité.",
    "truthDare.twist.hotseat.name": "Sur la sellette",
    "truthDare.twist.hotseat.text": "Pas de carte cette fois. À tour de rôle, chacun pose une question à {name}.",
    "truthDare.twist.pick.name": "À toi de choisir",
    "truthDare.twist.pick.text": "Quand tu as fini, c’est toi qui choisis qui joue ensuite.",
    "format.dragon.name": "Les Dents du dragon",
    "format.dragon.tagline": "Arrache une dent. Pourvu que ce ne soit pas celle-là.",
    // The Advent Calendar was taken out of the site. Its name is kept for the numbers it left in the admin panel.
    "format.advent.name": "Calendrier de l’Avent",
    "format.midnight.name": "Compte à rebours de minuit",
    "format.midnight.tagline": "La dernière heure de l’année, carte après carte.",
    "format.auction.name": "Adjugé, vendu !",
    "format.auction.tagline": "Devine le prix. Le plus loin boit.",
    "format.fireworks.name": "Allume la mèche",
    "format.fireworks.tagline": "Allume une fusée. Le ciel dit qui boit.",
    "dragon.intro": "Arrachez les dents du dragon chacun votre tour. La plupart sortent sans bruit. Une seule mord.",
    "dragon.setup": "Réglages des Dents du dragon",
    "dragon.rounds": "Manches",
    "dragon.temper": "Humeur",
    "dragon.temper.sleepy": "Endormi",
    "dragon.temper.grumpy": "Grognon",
    "dragon.temper.sleepy.hint": "Une dent mord à chaque manche.",
    "dragon.temper.grumpy.hint": "Deux dents mordent à chaque manche, qui finit donc plus vite.",
    "dragon.tricks": "Dents piégées",
    "dragon.tricks.hint": "Quelques dents sûres cachent une surprise. Touchez-en une pour la retirer.",
    "dragon.tricks.none": "Pas de dents piégées ce soir, juste la morsure.",
    "dragon.trick.gold": "Dent en or",
    "dragon.trick.gold.short": "Tu choisis qui suit",
    "dragon.trick.fire": "Souffle du dragon",
    "dragon.trick.fire.short": "Touche tous les autres",
    "dragon.trick.swish": "Coup de queue",
    "dragon.trick.swish.short": "Le tour repart en arrière",
    "dragon.trickTooth": "Dent piégée",
    "dragon.forfeit": "Un gage à chaque morsure",
    "dragon.forfeit.hint": "Qui se fait mordre fait aussi un petit gage.",
    "dragon.forfeits": "Vos propres gages",
    "dragon.forfeits.placeholder": "Chante le refrain de la dernière chanson que tu as écoutée.",
    "dragon.forfeits.hint": "Un par ligne. On complète avec les nôtres pour les autres manches.",
    "dragon.start": "Réveiller le dragon →",
    "dragon.preview": "Le dragon, qui attend la gueule ouverte",
    "dragon.rulesHeading": "Une dent mord",
    "dragon.rules": "Touchez une dent chacun votre tour pour l’arracher. La plupart sortent sans danger, mais une mord (deux si le dragon est grognon), et qui l’a arrachée boit. Puis les dents repoussent pour la manche suivante.",
    "dragon.rulesNote": "Attention aux dents piégées : la dent en or, le souffle du dragon et le coup de queue. De temps en temps, une morsure pique un peu plus. Lors d’une soirée à sec, une morsure n’est qu’une morsure.",
    "dragon.label": "La gueule ouverte du dragon. Choisis une dent à arracher.",
    "dragon.tooth.upper": "Arracher la dent du haut {number}",
    "dragon.tooth.lower": "Arracher la dent du bas {number}",
    "dragon.yourTurn": "{name}, arrache une dent.",
    "dragon.pickHeading": "{name}, qui arrache ensuite ?",
    "dragon.chomp": "Croc !",
    "dragon.bittenName": "Le dragon a eu {name}.",
    "dragon.odds": { one: "{count} dent sur {left} mord.", other: "{count} dents sur {left} mordent." },
    "dragon.odds.all": "Chaque dent qui reste mord !",
    "dragon.hint": "Choisis bien. Une dent fait claquer la mâchoire du dragon !",
    "dragon.hint.grumpy": "Choisis bien. Deux dents font claquer la mâchoire du dragon !",
    "dragon.regrown": "Les dents ont repoussé. Nouvelle gueule, nouvelles chances.",
    "dragon.safe": "Ouf. Dent sûre pour {name}.",
    "dragon.passed": "{name} passe son tour.",
    "dragon.pass": "Passer son tour",
    "dragon.nextUp": "Ensuite : {name}",
    "dragon.whoNext": "Qui arrache ensuite ?",
    "dragon.gold.text": { one: "{name} distribue {count} gorgée.", other: "{name} distribue {count} gorgées." },
    "dragon.gold.text.dry": "{name} choisit qui arrache ensuite.",
    "dragon.fire.text": { one: "Tout le monde sauf {name} boit {count} gorgée.", other: "Tout le monde sauf {name} boit {count} gorgées." },
    "dragon.fire.text.dry": "Tout le monde sauf {name} pousse son plus beau rugissement.",
    "dragon.swish.text": "Le tour repart dans l’autre sens.",
    "dragon.bite.text": { one: "{name} boit {count} gorgée.", other: "{name} boit {count} gorgées." },
    "dragon.bite.text.dry": "On ne boit pas ce soir. {name} n’a plus qu’à faire avec.",
    "dragon.sting.double": "Double croc",
    "dragon.sting.splash": "Éclaboussures",
    "dragon.sting.share": "Plus un",
    "dragon.sting.splash.text": { one: "{name} boit {count} gorgée. Une gorgée aussi pour {others}.", other: "{name} boit {count} gorgées. Une gorgée aussi pour {others}." },
    "dragon.sting.share.text": { one: "{name} boit {count} gorgée et choisit quelqu’un qui boit aussi.", other: "{name} boit {count} gorgées et choisit quelqu’un qui boit aussi." },
    "dragon.nextRound": "Manche suivante →",
    "dragon.results": "Voir les résultats →",
    "dragon.undo": "Annuler",
    "dragon.shut": "Le dragon a refermé la gueule d’un coup sec",
    "dragon.done": "Bien joué !",
    "dragon.favourite": "Le casse-croûte préféré du dragon : {name}",
    "dragon.steadiest": "La main la plus sûre : {name}",
    "dragon.tally": "Morsures par personne",
    "dragon.biteCount": { one: "morsure", other: "morsures" },
    "dragon.pullCount": { one: "{count} dent arrachée", other: "{count} dents arrachées" },
    "dragon.teethPulled": { one: "{count} dent arrachée ce soir", other: "{count} dents arrachées ce soir" },
    // Quiz of the Year, the New Year’s special among the trivia games. Its questions are in src/i18n/year/.
    "year.selectAll": "Tout choisir",
    "year.howTo": "Lisez les quatre choix à voix haute. Dites vos lettres en même temps. Révélez la réponse et cochez les personnes qui ont vu juste.",
    "year.memories": "Vos moments de l’année",
    "year.customize": "À vous de jouer",
    "year.title": "C’était 2026",
    "year.wish": "Bonne année à tous !",
    "year.country": "D’où venez-vous ?",
    "year.country.world": "Le monde entier",
    "year.country.DK": "Danemark",
    "year.country.DE": "Allemagne",
    "year.country.FR": "France",
    "year.country.GB": "Royaume-Uni",
    "year.country.JP": "Japon",
    "year.country.US": "États-Unis",
    "year.country.other": "Ailleurs",
    "year.place": "Votre pays",
    "year.placePlaceholder": "Belgique, Suisse, Québec…",
    "year.countryHint": "Jusqu’à cinq questions viennent de chez vous, le reste est la grande actualité du monde entier.",
    "year.countryHint.world": "Les douze questions portent sur la grande actualité du monde entier.",
    "year.countryHint.other": "La recherche des événements de ce pays peut prendre un peu plus de temps.",
    "year.needsPlace": "Écrivez d’abord votre pays, ou choisissez-en un dans la liste.",
    "year.areas": "On parle de quoi ?",
    "year.area.politics": "Actu et politique",
    "year.area.sport": "Sport",
    "year.area.culture": "Musique, ciné et télé",
    "year.area.science": "Science et nature",
    "year.area.odd": "Histoires insolites",
    "year.areas.all": "Un peu de tout. Touchez ce que vous voulez laisser de côté.",
    "year.areas.some": "Si un mois n’a rien d’autre à offrir, un autre sujet peut quand même s’y glisser.",
    "year.areas.none": "Rien n’est choisi, on parle donc de tout.",
    "year.notesPlaceholder": "Anna s’est mariée en juin. Tom a renversé le sapin de Noël.",
    "year.notesHint": "Racontez un souvenir en précisant le mois. Avec « {create} », un ou deux souvenirs peuvent devenir des questions. « {surprise} » puise uniquement dans notre collection.",
    "year.storyHint": "À lire après la réponse.",
    "year.worthHint": "Plus la question d’un mois est difficile, plus elle rapporte : 100, 200 ou 300 points.",
    "year.notice.ready": "Un quiz tiré de notre propre réserve de questions sur 2026 est prêt.",
    "year.notice.world": "Notre réserve n’a encore rien de là-bas : ce quiz parle donc du monde entier. « Créer le jeu » cherche votre pays.",
    "year.notice.notFound": "Nous n’avons pas trouvé assez d’actualités de là-bas à temps : ce quiz parle du monde entier. Vous pouvez réessayer.",

    // Light the Fuse, the New Year’s special among the drinking games.
    "fireworks.minutes": "env. {minutes} min",
    "fireworks.intro": "Allumez une fusée à tour de rôle. Le ciel vous dit qui lève son verre.",
    "fireworks.setup": "Préparer Allume la mèche",
    "fireworks.many": "Il y a de la place pour 12 autour de la caisse.",
    "fireworks.start": "Ouvrir la caisse →",
    "fireworks.preview": "Un feu d’artifice sur une ville la nuit, et cinq fusées prêtes à partir",
    "fireworks.rulesHeading": "Un doigt, une gorgée",
    "fireworks.rules": "À tour de rôle, allumez une fusée. Elle éclate, et le ciel dit qui boit : toi, tes voisins, tous ceux en noir, ou la dernière personne à toucher le sol.",
    "fireworks.rulesNote": "Aucune question, aucun gage. Quand la caisse est vide, vous faites le compte à rebours ensemble et tout le monde trinque.",
    "fireworks.size": "Fusées dans la caisse",
    "fireworks.kinds": "Quoi d’autre dans la caisse ?",
    "fireworks.kinds.who": "Tous ceux qui…",
    "fireworks.kinds.who.short": "boivent si ça colle",
    "fireworks.kinds.last": "Qui sera en dernier…",
    "fireworks.kinds.last.short": "boit",
    "fireworks.kinds.together": "Tous ensemble",
    "fireworks.kinds.together.short": "on le fait, puis on boit",
    "fireworks.kinds.rule": "Règles maison",
    "fireworks.kinds.rule.short": "jusqu’à la suivante",
    "fireworks.kinds.hint": "Touche une case pour l’enlever.",
    "fireworks.kinds.none": "Juste des noms, des toasts et un pétard mouillé.",
    "fireworks.own": "Vos propres « Tous ceux qui… »",
    "fireworks.own.placeholder": "Tous ceux qui étaient au chalet",
    "fireworks.own.hint": "Une idée par ligne. Chacune entre une fois dans la caisse.",
    "fireworks.own.read": { one: "{count} ligne est dans la caisse.", other: "{count} lignes sont dans la caisse." },
    "fireworks.own.left": { one: "{count} ne rentre pas dans une si petite caisse.", other: "{count} ne rentrent pas dans une si petite caisse." },
    "fireworks.undo": "Annuler",
    "fireworks.opening": "Une heure avant minuit",
    "fireworks.progress": "Encore {count}",
    "fireworks.first": "{name}, allume la première !",
    "fireworks.next": "{name}, allume la suivante !",
    "fireworks.pick": "Choisis une fusée à allumer",
    "fireworks.rocket": "Fusée {number}",
    "fireworks.kind.you": "Retour de flamme",
    "fireworks.kind.all": "Pour tous",
    "fireworks.kind.give": "Ta tournée",
    "fireworks.kind.sides": "Des deux côtés",
    "fireworks.kind.lands": "Fusée perdue",
    "fireworks.kind.pair": "Deux d’un coup",
    "fireworks.kind.dud": "Pétard mouillé",
    "fireworks.kind.battery": "Le gros calibre",
    "fireworks.kind.who": "Ça colle ?",
    "fireworks.kind.last": "Vite !",
    "fireworks.kind.together": "Tous ensemble",
    "fireworks.kind.rule": "Nouvelle règle",
    "fireworks.sky.you": "Elle revient droit sur {name} !",
    "fireworks.sky.all": "Tout le monde !",
    "fireworks.sky.give": "{name} a le cœur sur la main",
    "fireworks.sky.sides": "Pluie d’étincelles sur {names}",
    "fireworks.sky.lands": "Elle retombe sur {target} !",
    "fireworks.sky.pair": "{name} et {target}, trinquez !",
    "fireworks.sky.dud": "Pfft. C’est tout.",
    "fireworks.sky.battery": "Tout le ciel explose !",
    "fireworks.drink": { one: "À boire : {count} gorgée.", other: "À boire : {count} gorgées." },
    "fireworks.drink.each": { one: "{count} gorgée chacun.", other: "{count} gorgées chacun." },
    "fireworks.drink.all": { one: "Santé ! {count} gorgée pour tout le monde.", other: "Santé ! {count} gorgées pour tout le monde." },
    "fireworks.drink.give": { one: "Distribue {count} gorgée.", other: "Distribue {count} gorgées." },
    "fireworks.drink.together": { one: "Puis buvez {count} gorgée.", other: "Puis buvez {count} gorgées." },
    "fireworks.drink.rule": { one: "Un oubli ? {count} gorgée.", other: "Un oubli ? {count} gorgées." },
    "fireworks.drink.dud": "Personne ne boit. Le bon moment pour un verre d’eau.",
    "fireworks.drink.midnight": { one: "Trinquez avec tout le monde et buvez {count} gorgée.", other: "Trinquez avec tout le monde et buvez {count} gorgées." },
    "fireworks.dry": "Criez « Bonne année ! »",
    "fireworks.dry.all": "Tous en chœur : « Bonne année ! »",
    "fireworks.dry.give": "Montre quelqu’un du doigt, qui crie « Bonne année ! »",
    "fireworks.dry.together": "Puis tous en chœur : « Bonne année ! »",
    "fireworks.dry.rule": "Un oubli ? On crie « Bonne année ! »",
    "fireworks.dry.dud": "Personne ne crie. Profitez du silence.",
    "fireworks.dry.midnight": "Trinquez avec tout le monde, peu importe ce qu’il y a dans le verre.",
    "fireworks.empty": "La caisse est vide. À vos verres !",
    "fireworks.countdown": "Compte à rebours",
    "fireworks.countAlong": "Tout le monde, bien fort !",
    "fireworks.skip": "Passer",
    "fireworks.over": "Bonne année !",
    "fireworks.tally": "Les plus touchés de la soirée",
    "fireworks.magnet": "L’aimant à fusées de la soirée : {name}",
    "fireworks.hits": { one: "{count} fois", other: "{count} fois" },
    "fireworks.litCount": "{count} fusées tirées",

    // Countdown to Midnight, the New Year's Eve special.
    "midnight.cardCount": "{count} cartes",
    "midnight.intro": "Chaque carte avance l’horloge du jeu de cinq minutes. Commencez quand vous voulez.",
    "midnight.setup": "Préparer le compte à rebours",
    "midnight.many": "Le compte à rebours accueille 12 personnes au plus.",
    "midnight.length": "L’horloge démarre à",
    "midnight.start": "Lancer l’horloge →",
    "midnight.rules": "Prenez les cartes à tour de rôle. Raconte, fais croire ta promesse à la table ou réponds juste, et tu distribues des gorgées. Sinon, tu les bois.",
    "midnight.rulesNote": "Certaines cartes sont pour tout le monde, et la dernière, c’est minuit. Les prédictions de la table reviennent à la fin, prêtes pour une photo.",
    "midnight.clock": "L’horloge indique {time}",
    "midnight.kind.look": "L’année passée",
    "midnight.kind.vow": "Une promesse",
    "midnight.kind.quiz": "Question du Nouvel An",
    "midnight.kind.point": "L’année à venir",
    "midnight.kind.crowd": "Toute la table",
    "midnight.kind.toast": "Un toast",
    "midnight.kind.midnight": "Minuit",
    "midnight.look.ask": "Récit fait par {name} ?",
    "midnight.look.yes": "Raconté",
    "midnight.vow.ask": "La table croit {name} ?",
    "midnight.vow.yes": "On y croit",
    "midnight.vow.no": "Jamais de la vie",
    "midnight.point.hint": "À trois, chacun montre quelqu’un du doigt.",
    "midnight.point.ask": "Qui a le plus de doigts pointés ?",
    "midnight.point.tie": "Égalité",
    "midnight.drink.look": { one: "Raconte et distribue {count} gorgée. Si tu passes, c’est toi qui la bois.", other: "Raconte et distribue {count} gorgées. Si tu passes, c’est toi qui les bois." },
    "midnight.drink.vow": { one: "Si la table y croit, distribue {count} gorgée. Sinon, c’est toi qui la bois.", other: "Si la table y croit, distribue {count} gorgées. Sinon, c’est toi qui les bois." },
    "midnight.drink.point": { one: "Qui a le plus de doigts pointés boit {count} gorgée.", other: "Qui a le plus de doigts pointés boit {count} gorgées." },
    "midnight.dry.look": "Raconte pour gagner la carte, ou passe.",
    "midnight.dry.vow": "Si la table y croit, la carte est à toi.",
    "midnight.dry.quiz": "Réponds juste pour gagner la carte.",
    "midnight.dry.point": "Pas d’alcool ce soir : qui a le plus de doigts pointés fait une révérence.",
    "midnight.last.won": "La carte revient à {names}.",
    "midnight.strike": "Comptez ensemble à partir de dix, trinquez tous et criez-le bien fort !",
    "midnight.finish": "Bonne année ! →",
    "midnight.over": "Bonne année {year} !",
    "midnight.star": "Star de la soirée : {name}",
    "midnight.stars": "Stars de la soirée : {name}",
    "midnight.foretold": "Ce que la table prédit pour {year}",
    "midnight.tally": "Cartes gagnées",
    "midnight.wonCount": { one: "{count} carte", other: "{count} cartes" },
    "midnight.rulesHeading": "Comment jouer",
    "midnight.undo": "Annuler",
    "midnight.reveal": "Voir la réponse",
    "midnight.answer": "Réponse",
    "midnight.didRight": "Bonne réponse de {name} ?",
    "midnight.right": "Juste",
    "midnight.wrong": "Faux",
    "midnight.pass": "Passer",
    "midnight.stuck": "Qui a séché ?",
    "midnight.nobody": "Personne",
    "midnight.everyone": "Tout le monde",
    "midnight.drink.quiz": { one: "Juste : distribue {count} gorgée. Faux : bois-la.", other: "Juste : distribue {count} gorgées. Faux : bois-les." },
    "midnight.drink.everyone": { one: "Qui sèche en premier boit {count} gorgée.", other: "Qui sèche en premier boit {count} gorgées." },
    "midnight.drink.toast": { one: "Tout le monde boit {count} gorgée.", other: "Tout le monde boit {count} gorgées." },
    "midnight.dry.everyone": "Pas d’alcool ce soir : qui sèche fait une révérence.",
    "midnight.last.give": { one: "{names} : {count} gorgée à distribuer.", other: "{names} : {count} gorgées à distribuer." },
    "midnight.last.drink": { one: "{names} : {count} gorgée à boire.", other: "{names} : {count} gorgées à boire." },
    "auction.intro": "Un T. rex, le blouson d’une star, un nugget de poulet : tout a vraiment été vendu. Chacun annonce le prix payé selon lui. Le plus proche remporte le lot, le plus loin boit.",
    "auction.setup": "Préparer la vente",
    "auction.many": "La salle compte douze places. Retirez quelques noms de la liste.",
    "auction.empty": "Rien à vendre pour l’instant. Gardez une collection ou ajoutez un lot à vous.",
    "auction.rounds": "Lots",
    "auction.rounds.short": { one: "Seulement {count} lot à vendre. Gardez-en plus ou ajoutez les vôtres.", other: "Seulement {count} lots à vendre. Gardez-en plus ou ajoutez les vôtres." },
    "auction.kinds": "Collections",
    "auction.kinds.hint": "Ce qui passe sous le marteau. Touchez-en une pour la retirer, ou ajoutez Osé pour une vente plus coquine.",
    "auction.kinds.none": "Ce soir, seulement vos propres lots.",
    "auction.kinds.bold": "Osé est de la partie : toilettes, sous-vêtements et pire encore. Coquin, jamais vulgaire. Touchez pour le retirer.",
    "auction.kind.treasure": "Trésors",
    "auction.kind.treasure.short": "Art, joyaux et raretés",
    "auction.kind.fame": "Célébrités",
    "auction.kind.fame.short": "Les affaires des stars",
    "auction.kind.odd": "Curiosités",
    "auction.kind.odd.short": "Quelqu’un a payé pour ça",
    "auction.kind.pop": "Pop culture",
    "auction.kind.pop.short": "Écrans, jeux vidéo et Internet",
    "auction.kind.line": "Osé",
    "auction.kind.line.short": "Toilettes, dessous et pire",
    "auction.kind.own": "Lot maison",
    "auction.twists": "Lots à surprise",
    "auction.twists.hint": "De temps en temps, un lot a sa propre règle. Touchez-en une pour la retirer.",
    "auction.twists.none": "Pas de surprise : juste les offres. Touchez-en une pour l’ajouter.",
    "auction.twist.double": "Lot vedette",
    "auction.twist.double.short": "Les gorgées comptent double",
    "auction.twist.double.text": "Le clou de la vente : les gorgées comptent double.",
    "auction.twist.under": "Sans dépasser",
    "auction.twist.under.short": "Trop haut, et tu bois",
    "auction.twist.under.text": "Une offre au-dessus du prix est éliminée et boit. La plus proche par en dessous remporte le lot.",
    "auction.twist.war": "Duel d’enchères",
    "auction.twist.war.short": "Les deux offres voisines boivent",
    "auction.twist.war.text": "Les deux offres les plus proches l’une de l’autre trinquent et boivent une gorgée chacune.",
    "auction.own": "Vos propres lots",
    "auction.own.placeholder": "La première voiture de Mads ; 12 000",
    "auction.own.hint": "Un par ligne : l’objet, un point-virgule, le prix. Les vôtres passent en premier.",
    "auction.own.read": { one: "{count} lot prêt pour la vente.", other: "{count} lots prêts pour la vente." },
    "auction.own.skipped": { one: "{count} ligne n’a pas encore de prix.", other: "{count} lignes n’ont pas encore de prix." },
    "auction.start": "Ouvrir la vente →",
    "auction.preview": "Un marteau au-dessus de son socle, et des palettes levées",
    "auction.rulesHeading": "Le plus proche remporte le lot",
    "auction.rules": "Chaque lot a vraiment été vendu. Faites passer le téléphone : chacun tape ce que l’acheteur a payé selon lui, et deux offres ne peuvent pas être identiques. Puis le marteau tombe. Le plus proche remporte le lot et distribue des gorgées, le plus loin boit.",
    "auction.rulesNote": "Une offre à moins d’un dixième du prix, c’est dans le mille : tous les autres boivent une gorgée. Lors d’une soirée à sec, on joue pour la gloire.",
    "auction.progress": "Lot {number} sur {total}",
    "auction.question": "Vendu à quel prix ?",
    "auction.in.USD": "Offres en dollars américains",
    "auction.in.GBP": "Offres en livres sterling",
    "auction.in.EUR": "Offres en euros",
    "auction.in.JPY": "Offres en yens japonais",
    "auction.in.unit": "Offres en {unit}",
    "auction.bids": "Les offres",
    "auction.yourBid": "{name}, vendu à quel prix ?",
    "auction.bid": "Enchérir",
    "auction.addZeros": "Ajouter trois zéros",
    "auction.pad": "Touches des chiffres",
    "auction.pad.back": "Effacer le dernier chiffre",
    "auction.pass": "Pas d’offre",
    "auction.taken": "{name} a déjà annoncé ce prix. Choisis un autre nombre.",
    "auction.allIn": "Toutes les offres sont là.",
    "auction.hammer": "Faire tomber le marteau",
    "auction.sold": "Adjugé !",
    "auction.soldFor": "Vendu pour",
    "auction.story": "L’histoire",
    "auction.gap.under": "{amount} en dessous",
    "auction.gap.over": "{amount} au-dessus",
    "auction.gap.exact": "Pile le prix",
    "auction.tag.closest": "Le plus proche",
    "auction.tag.spot": "Dans le mille",
    "auction.tag.furthest": "Le plus loin",
    "auction.tag.out": "Au-dessus",
    "auction.stake": { one: "Le plus proche distribue {count} gorgée. Le plus loin en boit {count}.", other: "Le plus proche distribue {count} gorgées. Le plus loin en boit {count}." },
    "auction.stake.two": { one: "Le plus loin boit {count} gorgée.", other: "Le plus loin boit {count} gorgées." },
    "auction.stake.dry": "Le plus proche remporte le lot. Ce soir, pour la gloire.",
    "auction.unsold": "Aucune offre. Le lot retourne au coffre.",
    "auction.nobody": "Tout le monde a dépassé. Personne ne remporte le lot.",
    "auction.won": "Le lot est adjugé à {names}.",
    "auction.give": { one: "{names} : le plus proche. Distribue {count} gorgée.", other: "{names} : le plus proche. Distribue {count} gorgées." },
    "auction.drink": { one: "{names} : le plus loin. Bois {count} gorgée.", other: "{names} : le plus loin. Bois {count} gorgées." },
    "auction.out": { one: "{names} : au-dessus du prix. Bois {count} gorgée.", other: "{names} : au-dessus du prix. Bois {count} gorgées." },
    "auction.spot": "{names} : dans le mille ! Tous les autres boivent une gorgée.",
    "auction.spot.dry": "{names} : dans le mille ! On applaudit.",
    "auction.war": "Duel d’enchères : {names} trinquent et boivent une gorgée chacun.",
    "auction.nextLot": "Lot suivant →",
    "auction.results": "Voir les résultats →",
    "auction.undo": "Annuler",
    "auction.done": "Tout est vendu !",
    "auction.top": "As des enchères : {name}",
    "auction.tops": "As des enchères : {name}",
    "auction.wild": "Offres les plus folles : {name}",
    "auction.tally": "Lots remportés",
    "auction.wonCount": { one: "{count} lot", other: "{count} lots" },
    "auction.sale": { one: "{count} lot vendu", other: "{count} lots vendus" },
  },
  "samples": {
    "board": {
      "title": "Soirée ciné",
      "categories": [
        {
          "name": "À l’écran",
          "items": [
            {
              "question": "Quels personnages jaunes ont Gru pour patron ?",
              "answer": "Les Minions"
            },
            {
              "question": "Dans quel film un garçon prénommé Kevin défend-il sa maison contre deux cambrioleurs ?",
              "answer": "Maman, j’ai raté l’avion !"
            },
            {
              "question": "Quel film de 1975 a dégoûté toute une génération de la baignade, alors que son requin mécanique tombait sans cesse en panne ?",
              "answer": "Les Dents de la mer"
            },
            {
              "question": "Quel film de 1995, premier long métrage entièrement réalisé en images de synthèse, a pour héros un cow-boy et un ranger de l’espace ?",
              "answer": "Toy Story"
            },
            {
              "question": "Quel réalisateur, père du Voyage de Chihiro et de Mon voisin Totoro, a annoncé plusieurs fois sa retraite sans jamais s’y tenir ?",
              "answer": "Hayao Miyazaki"
            }
          ]
        },
        {
          "name": "Pause grignotage",
          "items": [
            {
              "question": "Quel en-cas obtient-on en chauffant des grains de maïs séchés jusqu’à ce qu’ils éclatent ?",
              "answer": "Le pop-corn"
            },
            {
              "question": "Quel fruit vert est l’ingrédient principal du guacamole ?",
              "answer": "L’avocat"
            },
            {
              "question": "Quelle spécialité salée, cuite au four, est souvent façonnée en nœud et parsemée de gros sel ?",
              "answer": "Le bretzel"
            },
            {
              "question": "Quelles chips empilables sont vendues en tube depuis les années 1960, pour arriver entières ?",
              "answer": "Les Pringles"
            },
            {
              "question": "Les nachos ont été servis pour la première fois dans les années 1940 à Piedras Negras, au Mexique. À qui doivent-ils leur nom ?",
              "answer": "À leur inventeur, Ignacio « Nacho » Anaya"
            }
          ]
        },
        {
          "name": "Musique, maestro !",
          "items": [
            {
              "question": "Quel groupe traverse un passage piéton, à la queue leu leu, sur la pochette d’Abbey Road ?",
              "answer": "Les Beatles"
            },
            {
              "question": "Quelle chanteuse a intitulé ses albums 19, 21, 25 et 30, d’après l’âge qu’elle avait en les écrivant ?",
              "answer": "Adele"
            },
            {
              "question": "À quel compositeur doit-on la musique de Star Wars, d’E.T. et de Jurassic Park ?",
              "answer": "John Williams"
            },
            {
              "question": "Quel mot italien demande aux musiciens de jouer de plus en plus fort, et se dit aussi de tout ce qui monte en puissance ?",
              "answer": "Crescendo"
            },
            {
              "question": "Quel compositeur a signé la musique du Roi lion, d’Inception et d’Interstellar ?",
              "answer": "Hans Zimmer"
            }
          ]
        },
        {
          "name": "Joker",
          "items": [
            {
              "question": "Quel animal porte des rayures noires et blanches aussi uniques qu’une empreinte digitale ?",
              "answer": "Le zèbre"
            },
            {
              "question": "Quelle planète abrite une tempête plus grande que la Terre, la Grande Tache rouge ?",
              "answer": "Jupiter"
            },
            {
              "question": "Quel animal marin possède trois cœurs et huit bras ?",
              "answer": "La pieuvre (ou le poulpe)"
            },
            {
              "question": "Quel pays couvre le plus de fuseaux horaires au monde, douze en tout, grâce à ses territoires d’outre-mer ?",
              "answer": "La France"
            },
            {
              "question": "Quelle planète tourne couchée sur le côté, avec un axe incliné d’environ 98 degrés ?",
              "answer": "Uranus"
            }
          ]
        },
        {
          "name": "Héros et méchants",
          "items": [
            {
              "question": "Quel jeune sorcier porte une cicatrice en forme d’éclair sur le front ?",
              "answer": "Harry Potter"
            },
            {
              "question": "Sous le masque de quel super-héros se cache Peter Parker ?",
              "answer": "Spider-Man"
            },
            {
              "question": "Quel méchant lance à Luke Skywalker : « Je suis ton père » ?",
              "answer": "Dark Vador"
            },
            {
              "question": "Quel archéologue aventurier a une peur bleue des serpents ?",
              "answer": "Indiana Jones"
            },
            {
              "question": "Comment s’appelle l’ordinateur qui se retourne contre son équipage dans 2001, l’Odyssée de l’espace ?",
              "answer": "HAL 9000 (CARL 500 en version française)"
            }
          ]
        }
      ],
      "final": {
        "category": "Box-office",
        "question": "Quel film de 1997 a remporté 11 Oscars et a été le premier à dépasser le milliard de dollars de recettes dans le monde ?",
        "answer": "Titanic"
      }
    },
    "quiz": {
      "title": "Un peu de tout",
      "items": [
        {
          "question": "Quel pays a donné au monde à la fois le sauna et les Moumines ?",
          "options": [
            "Suède",
            "Finlande",
            "Norvège",
            "Estonie"
          ],
          "correct": 1
        },
        {
          "question": "Quel animal dort en tenant la patte de son voisin pour ne pas partir à la dérive ?",
          "options": [
            "Phoque",
            "Castor",
            "Loutre de mer",
            "Manchot"
          ],
          "correct": 2
        },
        {
          "question": "Quel tableau, volé au Louvre en 1911, y est revenu deux ans plus tard plus célèbre que jamais ?",
          "options": [
            "La Nuit étoilée",
            "La Jeune Fille à la perle",
            "La Ronde de nuit",
            "La Joconde"
          ],
          "correct": 3
        },
        {
          "question": "Quelle est la langue maternelle la plus parlée au monde ?",
          "options": [
            "Chinois mandarin",
            "Anglais",
            "Espagnol",
            "Hindi"
          ],
          "correct": 0
        },
        {
          "question": "Quel jeu de société descend du Landlord’s Game, breveté en 1904 pour montrer comment les propriétaires s’enrichissent sur le dos des locataires ?",
          "options": [
            "Risk",
            "Monopoly",
            "Cluedo",
            "Destins"
          ],
          "correct": 1
        },
        {
          "question": "Quel organe peut retrouver sa taille d’origine même après qu’on en a retiré plus de la moitié ?",
          "options": [
            "Cœur",
            "Rein",
            "Foie",
            "Poumon"
          ],
          "correct": 2
        },
        {
          "question": "Quelle ville a été la capitale du Japon pendant plus de mille ans, avant Tokyo ?",
          "options": [
            "Osaka",
            "Nara",
            "Nagasaki",
            "Kyoto"
          ],
          "correct": 3
        },
        {
          "question": "De quel sport vient le « coup du chapeau », ou hat-trick ?",
          "options": [
            "Football",
            "Cricket",
            "Hockey sur glace",
            "Rugby"
          ],
          "correct": 1
        },
        {
          "question": "Quelle planète met plus de temps à tourner une fois sur elle-même qu’à faire le tour du Soleil ?",
          "options": [
            "Vénus",
            "Mercure",
            "Mars",
            "Jupiter"
          ],
          "correct": 0
        },
        {
          "question": "Dans quel pays la pizza hawaïenne, avec son jambon et son ananas, a-t-elle été inventée en 1962 ?",
          "options": [
            "États-Unis",
            "Italie",
            "Canada",
            "Australie"
          ],
          "correct": 2
        }
      ]
    },
    "connection": {
      "title": "Quel est le lien ?",
      "items": [
        {
          "clues": [
            "Part",
            "Four à bois",
            "Mozzarella"
          ],
          "answer": "La pizza"
        },
        {
          "clues": [
            "Soie",
            "Cire",
            "Miel"
          ],
          "answer": "Fabriqués par des insectes"
        },
        {
          "clues": [
            "Canari",
            "Banane",
            "Leader du Tour de France"
          ],
          "answer": "Le jaune"
        },
        {
          "clues": [
            "Crosse",
            "Patinoire",
            "Palet"
          ],
          "answer": "Le hockey sur glace"
        },
        {
          "clues": [
            "Angola",
            "Brésil",
            "Portugal"
          ],
          "answer": "Des pays où l’on parle portugais"
        },
        {
          "clues": [
            "Cheddar",
            "Marathon",
            "Champagne"
          ],
          "answer": "Ils doivent leur nom à un lieu"
        },
        {
          "clues": [
            "Podium",
            "Flamme",
            "Cinq anneaux"
          ],
          "answer": "Les Jeux olympiques"
        },
        {
          "clues": [
            "Mélèze",
            "Cèdre",
            "Pin"
          ],
          "answer": "Des conifères"
        }
      ]
    },
    "likely": {
      "title": "Syndrome du personnage principal",
      "items": [
        {
          "prompt": "sympathiser avec tous les invités d’un mariage sans connaître les mariés"
        },
        {
          "prompt": "transformer un passage au supermarché en quête annexe de trois heures"
        },
        {
          "prompt": "emporter sept tenues pour une seule nuit loin de chez soi"
        },
        {
          "prompt": "envoyer un vocal si long qu’il lui faudrait des chapitres"
        },
        {
          "prompt": "dire « juste un verre » et faire la fermeture"
        },
        {
          "prompt": "répondre à un message trois jours après, comme si de rien n’était"
        },
        {
          "prompt": "ouvrir une conversation de groupe rien que pour choisir le nom de la conversation de groupe"
        },
        {
          "prompt": "improviser un discours de mariage que personne n’a demandé"
        },
        {
          "prompt": "réserver un vol à 2 h du matin et ne s’en souvenir qu’au petit-déj"
        },
        {
          "prompt": "craquer pour le barman ou la barmaid avant même la première tournée"
        },
        {
          "prompt": "rentrer de soirée avec toute la vie d’un inconnu et la recette de sa mère"
        },
        {
          "prompt": "entraîner tout un bar karaoké à chanter en chœur, et faux"
        }
      ]
    },
    "never": {
      "title": "Petits aveux",
      "items": [
        {
          "prompt": "passé plus de temps à choisir un film qu’à en regarder un"
        },
        {
          "prompt": "répété une dispute sous la douche, et gagné haut la main"
        },
        {
          "prompt": "annulé une soirée et ressenti un pur bonheur"
        },
        {
          "prompt": "ri à une blague sans la comprendre, en priant pour qu’on ne me demande rien"
        },
        {
          "prompt": "fait semblant de recevoir un appel pour fuir une conversation"
        },
        {
          "prompt": "liké par erreur une très vieille photo en stalkant quelqu’un"
        },
        {
          "prompt": "enfilé ma plus belle tenue pour une soirée qui a fini en jogging devant un repas livré"
        },
        {
          "prompt": "raconté toute ma vie à un chauffeur de taxi"
        },
        {
          "prompt": "prétendu rentrer « tôt » avant de me faire griller ailleurs une heure plus tard"
        },
        {
          "prompt": "écourté un rencard en inventant une urgence"
        },
        {
          "prompt": "découvert au réveil une commande de bouffe dont je n’ai aucun souvenir"
        },
        {
          "prompt": "embrassé quelqu’un et oublié son prénom avant le petit-déj"
        }
      ]
    }
  },
  "library": {
    "topics": [
      "Les objets du quotidien et leurs origines surprenantes",
      "Un tour du monde sans quitter le canapé",
      "Les animaux aux talents insoupçonnés",
      "Gastronomie, voyages et pop culture",
      "Jouets cultes et jeux de cour de récré",
      "Grandes vacances et road trips",
      "Espace, sciences et inventions",
      "Les films d’animation et leurs personnages",
      "Grandes premières et records en tout genre",
      "Ces choses plus anciennes qu’on ne le croit",
      "La science en cuisine et l’origine des aliments",
      "La musique au fil des décennies",
      "Drapeaux, capitales et frontières",
      "Sports, jeux et leurs règles insolites",
      "Mythes, légendes et folklore",
      "Le corps humain et son fonctionnement"
    ],
    "partyTopics": [
      "Les quêtes annexes des soirées à la maison",
      "Galères de vacances et road trips",
      "Grosses soirées et lendemains difficiles",
      "Obsessions culinaires et plans de fin de soirée",
      "Les légendes de la conversation de groupe",
      "Rencards ratés et premières rencontres gênantes",
      "Voyages catastrophe et heureux hasards",
      "Plaisirs coupables et mauvaises habitudes inoffensives",
      "Premiers jobs, chefs pénibles et pots de départ",
      "Karaoké, danse et talents discutables",
      "Manies de smartphone et heures perdues sur Internet",
      "Chaos en coloc et ratés en cuisine"
    ],
    "categories": [
      {
        "name": "Tour du monde",
        "items": [
          {
            "question": "Quel pays a la forme d’une botte qui tape dans un ballon ?",
            "answer": "L’Italie"
          },
          {
            "question": "Au large de la côte nord-est de quel pays s’étend le plus grand récif corallien du monde ?",
            "answer": "L’Australie"
          },
          {
            "question": "Quel fleuve traverse Vienne, Budapest et Belgrade avant de se jeter dans la mer Noire ?",
            "answer": "Le Danube"
          },
          {
            "question": "Quelle ville des Andes péruviennes était la capitale de l’Empire inca ?",
            "answer": "Cuzco"
          },
          {
            "question": "Quel pays possède le plus long littoral du monde, avec plus de 200 000 kilomètres de côtes ?",
            "answer": "Le Canada"
          }
        ]
      },
      {
        "name": "Règne animal",
        "items": [
          {
            "question": "Comment appelle-t-on une jeune grenouille avant qu’elle ait des pattes ?",
            "answer": "Un têtard"
          },
          {
            "question": "Quel oiseau incapable de voler pond le plus gros œuf de tous les oiseaux actuels ?",
            "answer": "L’autruche"
          },
          {
            "question": "Quels sont les seuls mammifères qui savent vraiment voler ?",
            "answer": "Les chauves-souris"
          },
          {
            "question": "Quelle salamandre du Mexique garde ses branchies plumeuses à l’âge adulte et peut faire repousser une patte perdue ?",
            "answer": "L’axolotl"
          },
          {
            "question": "Quel marsupial a des empreintes digitales si semblables aux nôtres qu’on peut les confondre ?",
            "answer": "Le koala"
          }
        ]
      },
      {
        "name": "La ludothèque",
        "items": [
          {
            "question": "Quel jeu se termine quand un joueur met le roi adverse « mat » ?",
            "answer": "Les échecs"
          },
          {
            "question": "Sur un dé classique, quelle somme donnent toujours deux faces opposées ?",
            "answer": "Sept"
          },
          {
            "question": "Quel sport se joue avec un volant à la place d’une balle ?",
            "answer": "Le badminton"
          },
          {
            "question": "Au bowling, comment appelle-t-on trois strikes d’affilée ?",
            "answer": "Un turkey (le mot anglais pour « dinde »)"
          },
          {
            "question": "Quel jeu de tour en bois tire son nom du mot swahili qui veut dire « construire » ?",
            "answer": "Le Jenga"
          }
        ]
      },
      {
        "name": "Espace et sciences",
        "items": [
          {
            "question": "Quelle force nous maintient les pieds sur terre ?",
            "answer": "La gravité"
          },
          {
            "question": "Quel gaz représente environ 78 % de l’air que nous respirons ? Indice : ce n’est pas l’oxygène.",
            "answer": "L’azote"
          },
          {
            "question": "Quel métal, liquide à température ambiante, servait autrefois dans les thermomètres ?",
            "answer": "Le mercure"
          },
          {
            "question": "Quelle planète est si légère pour sa taille qu’elle flotterait sur l’eau, si l’on trouvait une baignoire assez grande ?",
            "answer": "Saturne"
          },
          {
            "question": "Comment s’appelle la limite autour d’un trou noir au-delà de laquelle plus rien ne peut s’échapper ?",
            "answer": "L’horizon des événements"
          }
        ]
      }
    ],
    "finals": [
      {
        "category": "Sur la carte",
        "question": "Quel pays compte le plus d’îles au monde, avec plus de 260 000 au total ?",
        "answer": "La Suède"
      },
      {
        "category": "Le coffre à jouets",
        "question": "Quel jouet doit son nom à deux mots danois qui veulent dire « joue bien » ?",
        "answer": "Lego"
      },
      {
        "category": "Le corps humain",
        "question": "Quel organe consomme environ un cinquième de l’énergie du corps, alors qu’il ne représente qu’environ 2 % de son poids ?",
        "answer": "Le cerveau"
      }
    ],
    "quiz": [
      {
        "question": "Quelle forme ont les alvéoles d’une ruche ?",
        "options": [
          "Hexagone",
          "Carré",
          "Cercle",
          "Triangle"
        ],
        "correct": 0
      },
      {
        "question": "Quel alcool sert de base à la margarita classique ?",
        "options": [
          "Tequila",
          "Gin",
          "Vodka",
          "Rhum blanc"
        ],
        "correct": 0
      },
      {
        "question": "Où les ours polaires et les manchots se croisent-ils dans la nature ?",
        "options": [
          "Nulle part : il n’y a pas de manchots en Arctique",
          "Au Groenland",
          "Dans le nord du Canada",
          "Au Svalbard"
        ],
        "correct": 0
      },
      {
        "question": "Quelle capitale européenne est bâtie sur quatorze îles ?",
        "options": [
          "Stockholm",
          "Copenhague",
          "Amsterdam",
          "Helsinki"
        ],
        "correct": 0
      },
      {
        "question": "Quel animal construit des barrages si grands que le plus vaste se voit depuis l’espace ?",
        "options": [
          "Castor",
          "Loutre",
          "Blaireau",
          "Rat musqué"
        ],
        "correct": 0
      },
      {
        "question": "Sur un bateau, de quel côté est bâbord quand on regarde vers la proue ?",
        "options": [
          "À gauche",
          "À droite",
          "À l’avant",
          "À l’arrière"
        ],
        "correct": 0
      },
      {
        "question": "Qu’est-ce que les Aztèques utilisaient comme monnaie ?",
        "options": [
          "Des fèves de cacao",
          "Des grains de café",
          "Des gousses de vanille",
          "Des haricots noirs"
        ],
        "correct": 0
      },
      {
        "question": "Quel légume était surtout violet ou jaune avant que des maraîchers néerlandais ne popularisent sa version orange ?",
        "options": [
          "Carotte",
          "Citrouille",
          "Patate douce",
          "Poivron"
        ],
        "correct": 0
      },
      {
        "question": "Combien obtient-on en additionnant tous les numéros d’une roulette de casino ?",
        "options": [
          "666",
          "365",
          "500",
          "777"
        ],
        "correct": 0
      },
      {
        "question": "De quel instrument joue-t-on sans le toucher, en approchant les mains de deux antennes ?",
        "options": [
          "Thérémine",
          "Harmonica de verre",
          "Accordéon",
          "Kazoo"
        ],
        "correct": 0
      }
    ],
    "connections": [
      {
        "clues": [
          "Talon",
          "Lacets",
          "Semelle"
        ],
        "answer": "Les chaussures"
      },
      {
        "clues": [
          "Mêlée",
          "Essai",
          "Ballon ovale"
        ],
        "answer": "Le rugby"
      },
      {
        "clues": [
          "Couper",
          "Battre",
          "Distribuer"
        ],
        "answer": "Les cartes à jouer"
      },
      {
        "clues": [
          "Rigole",
          "Piste",
          "Quilles"
        ],
        "answer": "Le bowling"
      },
      {
        "clues": [
          "Pignons de pin",
          "Parmesan",
          "Basilic"
        ],
        "answer": "Le pesto"
      },
      {
        "clues": [
          "Mentonnière",
          "Paganini",
          "Stradivarius"
        ],
        "answer": "Le violon"
      },
      {
        "clues": [
          "Coucou",
          "Cadran",
          "Aiguilles"
        ],
        "answer": "Une horloge"
      },
      {
        "clues": [
          "Papyrus",
          "Pharaons",
          "Pyramides"
        ],
        "answer": "L’Égypte ancienne"
      }
    ],
    "party": {
      "likely": [
        "préparer un tableur pour une simple commande de pizzas",
        "convoquer une réunion au sommet pour choisir une chanson de karaoké",
        "se retrouver à faire la circulation dans une soirée qui n’est même pas la sienne",
        "organiser l’after avant même que la soirée ait commencé",
        "faire durer cinq heures un « petit café vite fait »",
        "appeler le videur, le DJ et le patron du kebab par leur prénom",
        "s’endormir à l’apéro et rater toute la soirée",
        "aller à un premier rencard et en revenir avec un business plan"
      ],
      "never": [
        "annoncé que je partais pour finalement rester une heure de plus",
        "suivi le mauvais groupe pendant une visite guidée",
        "débarqué en déguisement à une soirée qui n’était pas costumée",
        "refilé un cadeau à la personne qui me l’avait offert",
        "cliqué sur « Répondre à tous » pour un mail destiné à une seule personne",
        "prévenu le boulot que j’étais « malade » un lendemain de soirée",
        "piqué du nez dans le dernier train et rouvert les yeux au terminus",
        "matché avec une connaissance sur une appli de rencontre, et paniqué"
      ]
    },
    "lists": [
      {
        "question": "Quels étaient les dix pays les plus peuplés du monde en 2024, selon l’ONU ?",
        "source": "ONU, World Population Prospects 2024 (1er juillet 2024)",
        "answers": [
          "Inde",
          "Chine",
          "États-Unis",
          "Indonésie",
          "Pakistan",
          "Nigeria",
          "Brésil",
          "Bangladesh",
          "Russie",
          "Éthiopie"
        ],
        "outside": [
          "Mexique",
          "Japon",
          "Égypte"
        ]
      },
      {
        "question": "Quels sont les dix plus grands pays d’Afrique par superficie totale ?",
        "source": "Division de statistique de l’ONU, Annuaire démographique (superficie)",
        "answers": [
          "Algérie",
          "RD Congo",
          "Soudan",
          "Libye",
          "Tchad",
          "Niger",
          "Angola",
          "Mali",
          "Afrique du Sud",
          "Éthiopie"
        ],
        "outside": [
          "Mauritanie",
          "Égypte",
          "Tanzanie"
        ]
      },
      {
        "question": "Quels sont les dix plus grands États membres de l’Union européenne par superficie totale, la France comptée avec ses départements d’outre-mer ?",
        "source": "Eurostat, via les fiches pays de l’UE (2026)",
        "answers": [
          "France",
          "Espagne",
          "Suède",
          "Allemagne",
          "Finlande",
          "Pologne",
          "Italie",
          "Roumanie",
          "Grèce",
          "Bulgarie"
        ],
        "outside": [
          "Hongrie",
          "Portugal",
          "Autriche"
        ]
      },
      {
        "question": "Quels sont les dix plus grands États des États-Unis par superficie totale, terres et eaux comprises ?",
        "source": "US Census Bureau, State Area Measurements (2010)",
        "answers": [
          "Alaska",
          "Texas",
          "Californie",
          "Montana",
          "Nouveau-Mexique",
          "Arizona",
          "Nevada",
          "Colorado",
          "Oregon",
          "Wyoming"
        ],
        "outside": [
          "Michigan",
          "Minnesota",
          "Utah"
        ]
      },
      {
        "question": "Quels sont les dix pays qui ont produit le plus de vin en 2024 ?",
        "source": "OIV, bilan mondial de la vigne et du vin 2024 (avril 2025)",
        "answers": [
          "Italie",
          "France",
          "Espagne",
          "États-Unis",
          "Argentine",
          "Australie",
          "Chili",
          "Afrique du Sud",
          "Allemagne",
          "Portugal"
        ],
        "outside": [
          "Russie",
          "Roumanie",
          "Nouvelle-Zélande"
        ]
      },
      {
        "question": "Quelles sont les dix premières nations au tableau des médailles des JO d’été de 2024, classées par médailles d’or ?",
        "source": "CIO, tableau des médailles de Paris 2024 (or, puis argent, puis bronze)",
        "answers": [
          "États-Unis",
          "Chine",
          "Japon",
          "Australie",
          "France",
          "Pays-Bas",
          "Grande-Bretagne",
          "Corée du Sud",
          "Italie",
          "Allemagne"
        ],
        "outside": [
          "Nouvelle-Zélande",
          "Canada",
          "Ouzbékistan"
        ]
      },
      {
        "question": "Quels sont les dix plus grands objets du Système solaire par diamètre, Soleil compris ?",
        "source": "Fiches planétaires de la NASA et données du JPL",
        "answers": [
          "Soleil",
          "Jupiter",
          "Saturne",
          "Uranus",
          "Neptune",
          "Terre",
          "Vénus",
          "Mars",
          "Ganymède",
          "Titan"
        ],
        "outside": [
          "Mercure",
          "Callisto",
          "Io"
        ]
      },
      {
        "question": "Quels sont les dix plus grands pays d’Amérique du Sud par superficie totale ?",
        "source": "Division de statistique de l’ONU et chiffres nationaux (superficie)",
        "answers": [
          "Brésil",
          "Argentine",
          "Pérou",
          "Colombie",
          "Bolivie",
          "Venezuela",
          "Chili",
          "Paraguay",
          "Équateur",
          "Guyana"
        ],
        "outside": [
          "Uruguay",
          "Suriname"
        ]
      },
      {
        "question": "Quelles villes ont accueilli les dix derniers Jeux olympiques d’été organisés jusqu’à fin 2024 ? Les plus récents sont numéro 1.",
        "source": "CIO, liste des villes hôtes des Jeux olympiques",
        "answers": [
          "Paris",
          "Tokyo",
          "Rio de Janeiro",
          "Londres",
          "Pékin",
          "Athènes",
          "Sydney",
          "Atlanta",
          "Barcelone",
          "Séoul"
        ],
        "outside": [
          "Los Angeles",
          "Moscou",
          "Montréal"
        ]
      },
      {
        "question": "Quels sont les dix premiers éléments du tableau périodique, par numéro atomique ?",
        "source": "UICPA, tableau périodique des éléments",
        "answers": [
          "Hydrogène",
          "Hélium",
          "Lithium",
          "Béryllium",
          "Bore",
          "Carbone",
          "Azote",
          "Oxygène",
          "Fluor",
          "Néon"
        ],
        "outside": [
          "Sodium",
          "Magnésium",
          "Aluminium"
        ]
      },
      {
        "question": "Quelles sont les dix premières lettres de l’alphabet grec ?",
        "source": "L’alphabet grec",
        "answers": [
          "Alpha",
          "Bêta",
          "Gamma",
          "Delta",
          "Epsilon",
          "Zêta",
          "Êta",
          "Thêta",
          "Iota",
          "Kappa"
        ],
        "outside": [
          "Lambda",
          "Mu",
          "Nu"
        ]
      }
    ],
    "listTopics": [
      "Pays, villes et cartes du monde",
      "Sport : titres, médailles et records",
      "Hit-parades et best-sellers",
      "Cinéma et télévision en chiffres",
      "L’espace et la nature",
      "L’Europe en chiffres",
      "À boire et à manger autour du monde",
      "Un peu de tout"
    ],
    "titles": {
      "likely": "Le verdict de la bande",
      "never": "C’est vraiment arrivé",
      "board": "Catégories en pagaille",
      "quiz": "Quiz surprise",
      "connection": "Mélange mystère",
      "top10": "Top 10 en vrac"
    }
  },
  "truthDare": {
    "truth": [
      "Quelle est la dernière chose que tu as fait semblant d’aimer par politesse ?",
      "Quel mensonge sors-tu le plus souvent pour esquiver une soirée ?",
      "Quel est le truc le plus gamin que tu fais encore quand personne ne te regarde ?",
      "Qui, ici, a des goûts musicaux à bannir de l’enceinte, et quelles sont tes preuves ?",
      "Quel est le pire cadeau devant lequel tu as dû simuler la joie ?",
      "Quelle célébrité a été ton tout premier crush, et est-ce que tu assumes encore ?",
      "Quelle est ton excuse fétiche quand tu es en retard, et quelqu’un y a-t-il déjà cru ?",
      "Quelle est la chose la plus drôle que tu aies faite en essayant d’avoir l’air cool ?",
      "Quel compliment reçu il y a des années te trotte encore dans la tête ?",
      "À qui, ici, ne confierais-tu surtout pas ton téléphone déverrouillé, et pourquoi ?",
      "Quelle est la plus grosse bêtise qui t’ait valu des ennuis à l’école ?",
      "Quel achat fait après minuit as-tu dû justifier à l’arrivée du colis ?",
      "Quand as-tu prétendu être sous l’eau pour la dernière fois, et que faisais-tu en vrai ?",
      "Dans quel métier serais-tu une catastrophe, et en combien de temps te ferais-tu virer ?",
      "Qui, ici, donne les meilleurs conseils, et qui donne les plus divertissants ?",
      "Quelle raison ridicule a déjà suffi pour que quelqu’un cesse de te plaire ?",
      "Quel a été ton pire rencard, en trois phrases ?",
      "Quel message as-tu écrit puis effacé, et heureusement jamais envoyé ?",
      "Qu’as-tu fait en soirée dont tu n’as entendu parler que le lendemain ?",
      "Laquelle de tes opinions te ferait éjecter de la bande si tu la défendais pour de bon ?",
      "Qu’est-ce que tout le monde ici a l’air d’adorer et qu’en secret tu ne supportes pas ?",
      "Qui, ici, tiendrait le plus longtemps sur une île déserte, et qui craquerait en premier ?",
      "Quelle est ta recherche Internet la plus gênante du mois, parmi celles que tu oses dire tout haut ?",
      "Si la bande décernait des trophées, lequel gagnerais-tu, et lequel mériterais-tu vraiment ?"
    ],
    "dare": [
      "Vends à toute la table l’objet le plus proche de toi, comme s’il valait une fortune.",
      "Annonce ton petit-déjeuner de ce matin avec la voix d’une bande-annonce de film.",
      "Trouve un surnom à chaque personne autour de la table, du tac au tac.",
      "Décris pendant vingt secondes ce que fait la personne en face de toi, façon documentaire animalier.",
      "Montre comment tu danses quand ta chanson préférée passe, sans quitter ta chaise.",
      "Regarde la personne à ta droite dans les yeux pendant quinze secondes, sans rire.",
      "Présente le bulletin météo de cette table pour demain matin.",
      "Commande une pizza imaginaire comme un tragédien de la Comédie-Française.",
      "Raconte ta matinée comme un conte de fées, en commençant par « Il était une fois ».",
      "Mime un film jusqu’à ce que quelqu’un trouve le titre.",
      "Ne parle plus que par questions jusqu’à ton prochain tour.",
      "Fais un compliment à chaque personne autour de la table, en dix mots maximum.",
      "Improvise trente secondes de discours de témoin pour la personne à ta gauche.",
      "Entre dans la pièce comme tu entres en boîte, mais au ralenti.",
      "Imite quelqu’un de la table jusqu’à ce qu’on devine qui c’est.",
      "Transforme cette soirée en émission de téléréalité : annonce le concept et le rôle de chacun.",
      "Excuse-toi comme un politicien, c’est-à-dire sans vraiment t’excuser, pour ta dernière bêtise.",
      "Laisse la table choisir une chanson, puis déclame son refrain comme un poème tragique.",
      "Commente le prochain tour de jeu comme une finale de Coupe du monde.",
      "Échange ta place avec quelqu’un et joue son rôle jusqu’à ton prochain tour.",
      "Invente l’hymne de la bande et chante son premier vers.",
      "Fige-toi comme une statue : la table a dix secondes pour te faire rire.",
      "Porte un toast à la personne qui te connaît depuis le plus longtemps ici, anecdote vraie à l’appui.",
      "Jusqu’à ton prochain tour, ne réponds plus qu’au nouveau prénom que la table te choisit."
    ]
  },
  "naughty": {
    "titles": {
      "likely": "Les douze coquins",
      "never": "Entre les draps"
    },
    "topics": [
      "Coups d’un soir et retours au petit matin",
      "Fantasmes et envies secrètes",
      "Messages coquins et applis de rencontre",
      "Ratés au lit et catastrophes évitées de peu",
      "Jouets, tenues et jeux de rôle",
      "Le sexe là où il n’a rien à faire"
    ],
    "likely": [
      "faire un plan à trois et appeler ça du réseautage",
      "avoir un tiroir que personne d’autre n’a le droit d’ouvrir",
      "réveiller les voisins et recevoir un petit mot à ce sujet",
      "envoyer un nu sur le groupe de la famille",
      "proposer une position qui demande un échauffement",
      "recoucher avec un ex « pour tourner la page », trois fois",
      "inviter quelqu’un à voir un film et ne jamais le lancer",
      "filer à l’aube avec ses chaussures à la main",
      "emporter des menottes en week-end et perdre la clé",
      "donner des conseils de sexe non sollicités, avec des schémas",
      "essayer tout le Kamasutra et se froisser un muscle page trois",
      "obtenir une suite d’hôtel au charme et ne pas y dormir en solo",
      "disparaître avec quelqu’un à un mariage et revenir avec la chemise à l’envers",
      "choisir un mot de sécurité et en avoir besoin"
    ],
    "never": [
      "fait de plan à trois",
      "couché avec plus de dix personnes",
      "fait l’amour dehors en manquant de me faire surprendre",
      "simulé un orgasme digne d’un César",
      "envoyé un nu avant de paniquer sur le destinataire",
      "recouché avec un ex que j’avais juré d’oublier",
      "fait tant de bruit au lit que les voisins ont réagi",
      "utilisé une cravate, un foulard ou des menottes au lit",
      "caché un sextoy juste avant l’arrivée des invités",
      "eu de sentiments pour un plan cul régulier",
      "dormi chez quelqu’un sans connaître son prénom",
      "couché avec quelqu’un au travail, ni même tout planifié",
      "suivi le film en faisant l’amour",
      "fait de rêve érotique sur quelqu’un dans cette pièce"
    ],
    "truth": [
      "Avec combien de personnes as-tu couché, et est-ce le chiffre que tu donnes d’habitude ?",
      "As-tu déjà fait un plan à trois, et sinon, dirais-tu oui ?",
      "Quel est l’endroit le plus risqué où tu as fait l’amour ?",
      "Qu’est-ce qui t’excite et que tu n’as jamais dit à cette bande ?",
      "Quand as-tu simulé pour la dernière fois, et est-ce que ça s’est vu ?",
      "Quelle est la meilleure chose qu’on t’ait faite au lit, en une phrase ?",
      "Lumière allumée, lumière éteinte ou devant un miroir ?",
      "Quel fantasme réaliserais-tu ce mois-ci si on te le proposait ?",
      "Quel est le message le plus cochon de ton téléphone, sans dire à qui il s’adresse ?",
      "Quelqu’un est-il déjà entré au mauvais moment, et qu’as-tu dit ?",
      "Quel est ton record de vitesse entre « salut » et la chambre ?",
      "Qu’est-ce qui te coupe l’envie au lit, à tous les coups ?",
      "Tu préfères te faire attacher ou attacher l’autre ?",
      "Qu’y a-t-il dans ta table de nuit que tu préférerais qu’on ne trouve pas ?",
      "Que se passait-il dans ton dernier rêve érotique, si tu oses le dire ?",
      "Quelle est la pire phrase de drague qui ait vraiment marché sur toi ?",
      "Quel coup d’un soir recommencerais-tu volontiers, et pourquoi celui-là ?",
      "Quel est le raté le plus drôle qui te soit arrivé pendant l’amour ?",
      "Quelle est ta technique quand tu veux que quelqu’un rentre avec toi ?",
      "Quel est ton volume au lit, de la bibliothèque au festival ?",
      "Quel jouet, quelle tenue ou quel accessoire a mérité sa place dans ta chambre ?",
      "Quelle a été ta plus longue traversée du désert ces dernières années, et qui ou quoi y a mis fin ?",
      "Quelle rumeur sur ta vie sexuelle nous laisserais-tu volontiers répandre ?",
      "Qu’est-ce que plus de gens devraient savoir faire au lit, à ton avis ?"
    ],
    "dare": [
      "Lis le dernier message que tu as envoyé avec ta voix la plus sensuelle.",
      "Simule l’orgasme le plus convaincant possible sans bouger un muscle.",
      "Décris ta nuit idéale au lit uniquement avec des termes de cuisine.",
      "Fais une lap dance de vingt secondes à une chaise vide.",
      "Dis ta meilleure phrase de drague à la personne à ta gauche, comme si tu y croyais.",
      "Enlève une chaussette comme si c’était le final d’un strip-tease.",
      "Gémis le refrain d’une chanson jusqu’à ce que quelqu’un la reconnaisse.",
      "Fais une pub de trente secondes pour un sextoy qui n’existe pas encore.",
      "Mime en solo une position sexuelle jusqu’à ce que quelqu’un la devine.",
      "Dis des cochonneries au snack le plus proche pendant quinze secondes.",
      "Lance ton plus beau regard de braise à chaque personne de la table, l’une après l’autre.",
      "Lis l’étiquette la plus proche comme si c’était un roman érotique.",
      "Rédige à voix haute l’avis en ligne de tes performances au lit, comme pour un hôtel.",
      "Demande à quelqu’un ici un baiser, sur la bouche ou sur la joue, et accepte la réponse avec classe.",
      "Masse les épaules de quelqu’un qui dit oui pendant trente secondes, avec commentaires.",
      "Dis « j’ai été très vilain » ou « très vilaine » avec trois accents différents.",
      "Invente les premières lignes d’un roman érotique qui se passe dans cette pièce.",
      "Montre comment tu dragues à une heure de l’après-midi, puis à une heure du matin.",
      "Cite trois choses qui t’excitent en dix secondes, sans réfléchir.",
      "Fais la démonstration de ton meilleur baiser sur le dos de ta propre main.",
      "Donne à la table un cours de trente secondes sur l’art de parler cochon, avec exemples.",
      "Jusqu’à ton prochain tour, termine chaque phrase par « au lit ».",
      "Choisis un mot de sécurité pour cette bande et explique quand il servira.",
      "Commente un coup d’un soir imaginaire comme une finale de coupe, jusqu’au coup de sifflet final."
    ]
  },
  "dragon": [
    "Pousse ton plus beau rugissement de dragon. La table note sur dix.",
    "Parle comme un héraut royal jusqu’à ton prochain tour.",
    "Chante le refrain de la dernière chanson que tu as écoutée.",
    "Présente la personne à ta gauche comme la star d’une bande-annonce.",
    "Rejoue la morsure, au ralenti.",
    "Ne parle qu’en questions jusqu’à ton prochain tour.",
    "Commente le prochain tour comme un documentaire animalier.",
    "Prends une pose de vainqueur et tiens-la dix secondes.",
    "Donne un nom au dragon. Tout le monde l’utilise à partir de maintenant.",
    "Fais un discours de trente secondes pour recevoir le prix du meilleur casse-croûte.",
    "Échange ta place avec la personne de ton choix.",
    "Fais un compliment à chaque personne autour de la table, une phrase chacune."
  ],
  "midnight": {
    "look": [
      "Quelle a été ta meilleure soirée de l’année ?",
      "Qu’as-tu acheté cette année pour ne t’en servir qu’une seule fois ?",
      "Quelle chanson te rappellera toujours cette année ?",
      "De quelle toute petite chose de cette année es-tu fier ou fière ?",
      "Quel groupe de discussion aurait dû s’arrêter en mars ?",
      "À quoi as-tu dit oui cette année en le regrettant déjà sur la route ?",
      "Quelle a été ta meilleure excuse de l’année ?",
      "Qui à cette table t’a surpris cette année, et comment ?",
      "Qu’as-tu commencé cette année, puis arrêté sans rien dire ?",
      "Quel message as-tu écrit, effacé, puis réécrit cette année ?",
      "Jusqu’où as-tu fait la route cette année pour manger quelque chose ?",
      "Qu’as-tu enfin appris cette année que tout le monde savait déjà ?",
      "Quel gros titre le journal aurait-il fait sur toi cette année ?",
      "Quelle était ta résolution l’an dernier, et combien de temps a-t-elle tenu ?"
    ],
    "vow": [
      "Fais à la table une promesse sur ton téléphone.",
      "Fais une promesse sur ton réveil du matin.",
      "Promets d’apprendre quelque chose de nouveau, et dis pour quand.",
      "Promets quelque chose à quelqu’un de cette table pour la nouvelle année.",
      "Promets d’abandonner une petite manie qui rend les autres fous.",
      "Promets d’organiser quelque chose pour toute la table, et donne le mois.",
      "Fais une promesse sur ta vitesse de réponse aux messages.",
      "Promets de dire oui à quelque chose que tu refuses toujours."
    ],
    "quiz": [
      { "question": "Combien de grains de raisin mange-t-on à minuit en Espagne, un par coup de cloche ?", "answer": "12" },
      { "question": "Sous quelle plante s’embrasse-t-on à minuit pour se porter chance ?", "answer": "Le gui" },
      { "question": "Quel pays insulaire du Pacifique est le premier à entrer dans la nouvelle année ?", "answer": "Les Kiribati" },
      { "question": "Saint Sylvestre, fêté le 31 décembre, occupait quelle fonction ?", "answer": "Pape" },
      { "question": "Quel président a lancé la tradition des vœux télévisés aux Français ?", "answer": "Charles de Gaulle" },
      { "question": "Comment appelle-t-on une bouteille de champagne deux fois plus grande que la normale ?", "answer": "Un magnum" },
      { "question": "Janvier doit son nom à un dieu romain à deux visages, l’un tourné vers le passé, l’autre vers l’avenir. Lequel ?", "answer": "Janus" },
      { "question": "De quelle couleur sont les sous-vêtements que les Italiens portent au réveillon pour la chance ?", "answer": "Rouge" },
      { "question": "Au Danemark, on saute dans la nouvelle année à minuit. De quoi saute-t-on ?", "answer": "D’une chaise" },
      { "question": "Qu’est-ce qui descend le long d’un mât à Times Square, à New York, quand l’année s’achève ?", "answer": "Une boule" }
    ],
    "point": [
      "Qui abandonnera sa résolution en premier ?",
      "Qui déménagera en premier ?",
      "Qui rentrera avec un tatouage ?",
      "Qui arrivera en retard au prochain réveillon ?",
      "Qui changera de travail en premier ?",
      "Qui fera le buzz sans le vouloir ?",
      "Qui réservera un voyage sans vérifier les dates ?",
      "Qui annulera le plus de sorties ?",
      "Qui se mettra à courir et le dira à tout le monde ?",
      "Qui rapportera à la maison un animal que personne n’avait prévu ?"
    ],
    "crowd": [
      "À tour de rôle, {name} commence : citez un événement de cette année dans le monde. Qui sèche en premier perd.",
      "À tour de rôle, {name} commence : citez une résolution que tout le monde prend et que personne ne tient. Qui sèche en premier perd.",
      "À tour de rôle, {name} commence : dites « bonne année » dans une langue pas encore utilisée. Qui sèche en premier perd.",
      "À tour de rôle, {name} commence : citez quelque chose qui brille ou qui fait boum. Qui sèche en premier perd.",
      "À tour de rôle, {name} commence : comptez à rebours depuis trente et tapez dans vos mains à la place des multiples de trois. La première erreur perd.",
      "À tour de rôle, {name} commence : citez une chanson à passer juste après minuit. Qui sèche en premier perd."
    ],
    "toast": [
      "Un toast à qui a rendu cette soirée possible.",
      "Un toast à la pire idée de l’année. À trois, chacun crie la sienne en même temps.",
      "Un toast à la personne à ta gauche. Dis-lui une belle chose sur son année.",
      "Un toast à l’année qui s’en va. {name} lui dit adieu en une phrase.",
      "Un toast au ralenti, du premier « santé » au dernier tintement."
    ]
  },
  "auction": [
    { "kind": "treasure", "text": "Le ‘Salvator Mundi’ de Léonard de Vinci, le tableau le plus cher jamais vendu aux enchères (2017)", "story": "Il n’a plus été montré en public depuis la vente.", "price": 450312500, "currency": "USD" },
    { "kind": "treasure", "text": "Le pastel du ‘Cri’ d’Edvard Munch (2012)", "story": "Munch en a fait quatre versions. C’est la seule en mains privées.", "price": 119922500, "currency": "USD" },
    { "kind": "treasure", "text": "Le ‘Rabbit’ en acier brillant de Jeff Koons (2019)", "story": "Environ un mètre de haut. Jamais l’œuvre d’un artiste vivant ne s’était vendue aussi cher aux enchères.", "price": 91075000, "currency": "USD" },
    { "kind": "treasure", "text": "‘Love is in the Bin’ de Banksy, le tableau qui s’est autodétruit lors de sa première vente (2021)", "story": "Lors de cette première vente, trois ans plus tôt, il était parti pour environ 1 million de livres.", "price": 18582000, "currency": "GBP" },
    { "kind": "treasure", "text": "Stan, un squelette presque complet de Tyrannosaurus rex (2020)", "story": "Pendant plus d’un an, personne n’a su qui l’avait acheté. C’était Abou Dhabi, pour un nouveau muséum.", "price": 31847500, "currency": "USD" },
    { "kind": "treasure", "text": "Une Mercedes 300 SLR Uhlenhaut Coupé de 1955, l’une des deux seules construites (2022)", "story": "La voiture la plus chère jamais vendue. Mercedes l’a mise aux enchères dans son propre musée.", "price": 135000000, "currency": "EUR" },
    { "kind": "treasure", "text": "La Rolex Daytona que Paul Newman avait reçue de sa femme (2017)", "story": "Elle l’aurait payée environ 300 dollars. Les enchères ont duré douze minutes.", "price": 17752500, "currency": "USD" },
    { "kind": "treasure", "text": "Le Codex Leicester, carnet de Léonard de Vinci, acheté par Bill Gates (1994)", "story": "72 pages de l’écriture en miroir de Léonard, surtout sur l’eau.", "price": 30802500, "currency": "USD" },
    { "kind": "treasure", "text": "Une bouteille de whisky The Macallan 1926 (2023)", "story": "Il a passé soixante ans en fût, et seules 40 bouteilles ont été remplies.", "price": 2187500, "currency": "GBP" },
    { "kind": "treasure", "text": "Une carte de baseball de Mickey Mantle de 1952 en état presque parfait (2022)", "story": "Le patron du fabricant racontait avoir fait jeter en mer des camions entiers de cartes invendues de cette série.", "price": 12600000, "currency": "USD" },
    { "kind": "treasure", "text": "Le tout premier sac Birkin, créé pour Jane Birkin elle-même (2025)", "story": "Hermès l’a créé après que Jane Birkin s’est retrouvée assise à côté de son patron dans un avion.", "price": 8582500, "currency": "EUR" },
    { "kind": "treasure", "text": "‘Everydays: The First 5000 Days’, œuvre numérique de Beeple vendue sous forme de NFT (2021)", "story": "5 000 images, une par jour pendant plus de treize ans.", "price": 69346250, "currency": "USD" },
    { "kind": "fame", "text": "La guitare de Kurt Cobain au concert MTV Unplugged de Nirvana (2020)", "story": "L’acheteur était le fondateur des micros Røde.", "price": 6010000, "currency": "USD" },
    { "kind": "fame", "text": "La robe que portait Marilyn Monroe pour chanter ‘Happy Birthday, Mr. President’ (2016)", "story": "Kim Kardashian l’a empruntée pour le Met Gala en 2022.", "price": 4800000, "currency": "USD" },
    { "kind": "fame", "text": "Le pull rouge de la princesse Diana, avec un mouton noir parmi les blancs (2023)", "story": "Il a été retrouvé dans un grenier. Il était estimé entre 50 000 et 80 000 dollars.", "price": 1143000, "currency": "USD" },
    { "kind": "fame", "text": "Le piano quart de queue Yamaha de Freddie Mercury (2023)", "story": "Selon la maison de vente, il y a composé ‘Bohemian Rhapsody’.", "price": 1742000, "currency": "GBP" },
    { "kind": "fame", "text": "Le maillot que portait Diego Maradona pour son but de la ‘main de Dieu’ (2022)", "story": "L’Anglais Steve Hodge a échangé son maillot avec lui après le match.", "price": 7142500, "currency": "GBP" },
    { "kind": "fame", "text": "Le maillot de Michael Jordan lors de la finale NBA 1998, sa ‘Last Dance’ (2022)", "story": "Porté lors du premier match de la finale, perdu par les Bulls en prolongation. Ils ont quand même été champions.", "price": 10091000, "currency": "USD" },
    { "kind": "fame", "text": "Les souliers de rubis de Dorothy dans ‘Le Magicien d’Oz’, la paire qui avait été volée (2024)", "story": "Volés dans un musée en 2005. Le FBI les a retrouvés en 2018.", "price": 32500000, "currency": "USD" },
    { "kind": "fame", "text": "Une Aston Martin DB5 de James Bond avec des gadgets qui fonctionnent (2019)", "story": "Construite pour la promotion d’‘Opération Tonnerre’, plaques tournantes comprises.", "price": 6385000, "currency": "USD" },
    { "kind": "fame", "text": "La robe noire Givenchy d’Audrey Hepburn dans ‘Diamants sur canapé’ (2006)", "story": "L’argent devait servir à construire des écoles pour des enfants pauvres en Inde.", "price": 467200, "currency": "GBP" },
    { "kind": "fame", "text": "L’exemplaire n° 0000001 de l’Album blanc des Beatles, celui de Ringo Starr (2015)", "story": "On a longtemps dit que John Lennon avait le numéro un. Il dormait dans le coffre de Ringo à la banque.", "price": 790000, "currency": "USD" },
    { "kind": "fame", "text": "Le panneau de bois sur lequel Rose flotte à la fin de ‘Titanic’ (2024)", "story": "Ce n’est pas une porte, mais un morceau d’encadrement. Les fans se demandent encore si Jack y aurait tenu aussi.", "price": 718750, "currency": "USD" },
    { "kind": "fame", "text": "Le blouson en cuir noir d’Olivia Newton-John dans ‘Grease’ (2019)", "story": "L’acheteur le lui a rendu en cadeau.", "price": 243200, "currency": "USD" },
    { "kind": "odd", "text": "Une banane scotchée à un mur : l’œuvre ‘Comedian’ de Maurizio Cattelan (2024)", "story": "Neuf jours plus tard, l’acheteur a mangé la banane en conférence de presse. Celle de la vente avait coûté 35 cents.", "price": 6240000, "currency": "USD" },
    { "kind": "odd", "text": "Un croque au fromage vieux de dix ans où l’on verrait la Vierge Marie (2004)", "story": "Un casino en ligne l’a acheté. Il y manquait une bouchée.", "price": 28000, "currency": "USD" },
    { "kind": "odd", "text": "Un mouchoir dans lequel Scarlett Johansson s’est mouchée à la télé, vendu pour une bonne cause (2008)", "story": "Elle était enrhumée et disait en riant que Samuel L. Jackson l’avait contaminée.", "price": 5300, "currency": "USD" },
    { "kind": "odd", "text": "Un corn-flake en forme de l’État américain de l’Illinois (2008)", "story": "Deux sœurs l’ont trouvé au petit-déjeuner. eBay a retiré l’annonce, car c’était de la nourriture : elles ont vendu un bon à la place.", "price": 1350, "currency": "USD" },
    { "kind": "odd", "text": "Un déjeuner avec l’investisseur Warren Buffett, vendu pour une bonne cause (2022)", "story": "Le premier, en 2000, était parti pour 25 000 dollars. Celui-ci devait être le dernier, mais le déjeuner est revenu en 2026.", "price": 19000100, "currency": "USD" },
    { "kind": "odd", "text": "Buford, dans le Wyoming : une ville entière qui compte un seul habitant (2012)", "story": "Un acheteur vietnamien l’a rebaptisée du nom de sa marque de café.", "price": 900000, "currency": "USD" },
    { "kind": "odd", "text": "Un seul thon rouge à la vente du Nouvel An du marché aux poissons de Tokyo (2019)", "story": "Il pesait 278 kilos. L’acheteur se fait appeler le roi du thon.", "price": 333600000, "currency": "JPY" },
    { "kind": "odd", "text": "L’un des bicornes de Napoléon (2023)", "story": "Il en aurait possédé environ 120, et il les portait les pointes sur les côtés.", "price": 1932000, "currency": "EUR" },
    { "kind": "odd", "text": "Un mot sur la vie heureuse qu’Albert Einstein a laissé à un coursier d’hôtel à Tokyo en guise de pourboire (2017)", "story": "Il a dit au coursier que ce mot vaudrait peut-être un jour plus qu’un simple pourboire.", "price": 1560000, "currency": "USD" },
    { "kind": "odd", "text": "New Kim, un pigeon voyageur belge (2020)", "story": "Les enchères ont démarré à 200 euros. Deux enchérisseurs surnommés Super Duper et Hitman se sont battus jusqu’au bout.", "price": 1600000, "currency": "EUR" },
    { "kind": "odd", "text": "Une sculpture invisible de l’artiste Salvatore Garau : rien du tout, mais avec un certificat (2021)", "story": "Elle doit être exposée dans un espace vide d’environ un mètre cinquante de côté.", "price": 15000, "currency": "EUR" },
    { "kind": "odd", "text": "Une mèche de cheveux d’Elvis Presley, gardée par son coiffeur (2002)", "story": "Son coiffeur depuis plus de vingt ans a donné les mèches à un ami, qui les a vendues.", "price": 115120, "currency": "USD" },
    { "kind": "pop", "text": "‘Not a Flamethrower’, un lance-flammes vendu par The Boring Company, l’entreprise de tunnels d’Elon Musk (2018)", "story": "Les 20 000 exemplaires sont partis en quelques jours, soit dix millions de dollars de recettes.", "price": 500, "currency": "USD" },
    { "kind": "pop", "text": "‘I Am Rich’, une appli iPhone qui ne faisait rien d’autre qu’afficher une pierre rouge brillante (2008)", "story": "Huit personnes l’ont achetée avant qu’Apple la retire le lendemain, selon son créateur. Deux ont été remboursées.", "price": 999.99, "currency": "USD" },
    { "kind": "pop", "text": "Un nugget de poulet en forme de personnage du jeu ‘Among Us’ : l’offre gagnante sur eBay (2021)", "story": "Il venait d’un menu BTS de McDonald’s. Les enchères ont commencé à 99 cents.", "price": 99997, "currency": "USD" },
    { "kind": "pop", "text": "Un premier iPhone de 2007, encore scellé dans sa boîte (2023)", "story": "Neuf, il coûtait 499 dollars. C’était le petit modèle de 4 Go, qu’Apple a abandonné au bout de deux mois environ.", "price": 190373, "currency": "USD" },
    { "kind": "pop", "text": "Les sandales Birkenstock usées de Steve Jobs (2022)", "story": "Il les portait dans les années 70 et 80. Son intendant gardait ce que Jobs jetait.", "price": 218750, "currency": "USD" },
    { "kind": "pop", "text": "Wilson, le ballon de volley qui tenait compagnie à Tom Hanks dans ‘Seul au monde’ (2021)", "story": "On en attendait 60 000 livres au plus. De longues journées dans l’eau l’avaient un peu déformé.", "price": 287500, "currency": "GBP" },
    { "kind": "pop", "text": "La ‘Nintendo PlayStation’, prototype d’une console conçue par Nintendo et Sony et jamais sortie (2020)", "story": "Les deux se sont brouillés et Sony a fait sa propre console. Le vendeur avait eu celle-ci pour 75 dollars.", "price": 360000, "currency": "USD" },
    { "kind": "pop", "text": "La vidéo de famille ‘Charlie Bit My Finger’, vendue sous forme de NFT (2021)", "story": "La famille avait annoncé que la vidéo quitterait YouTube. L’acheteur a décidé de l’y laisser.", "price": 760999, "currency": "USD" },
    { "kind": "pop", "text": "Un droïde R2-D2 utilisé sur les tournages des films ‘Star Wars’ (2017)", "story": "Il est assemblé à partir de pièces utilisées dans la première trilogie et dans la prélogie.", "price": 2760000, "currency": "USD" },
    { "kind": "pop", "text": "Le premier tweet de Jack Dorsey, ‘just setting up my twttr’, vendu sous forme de NFT (2021)", "story": "Un an plus tard, son propriétaire en demandait 48 millions de dollars. À la fin de sa vente, la meilleure offre était d’environ 280 dollars.", "price": 2915835, "currency": "USD" },
    { "kind": "pop", "text": "La Batmobile originale de la série télé ‘Batman’ des années 60 (2013)", "story": "Son créateur avait racheté à Ford, pour un dollar, le concept-car Lincoln qui lui sert de base.", "price": 4620000, "currency": "USD" },
    { "kind": "pop", "text": "Une place à côté de Jeff Bezos pour le premier vol spatial habité de Blue Origin : l’offre gagnante (2021)", "story": "Le gagnant s’est désisté pour ‘conflit d’agenda’. Un jeune de 18 ans a volé à sa place.", "price": 28000000, "currency": "USD" },
    { "kind": "line", "text": "Une boîte de vraie bouse de taureau, l’offre du Black Friday du jeu Cards Against Humanity (2014)", "story": "30 000 boîtes sont parties en moins de deux heures. Le petit bénéfice a été donné à une association.", "price": 6, "currency": "USD" },
    { "kind": "line", "text": "Un bocal d’eau du bain de la star d’Internet Belle Delphine (2019)", "story": "‘Pas à boire’, prévenait sa boutique. Tout est parti en trois jours.", "price": 30, "currency": "USD" },
    { "kind": "line", "text": "La bougie parfumée de Gwyneth Paltrow, ‘This Smells Like My Vagina’ (2020)", "story": "Elle a été épuisée presque aussitôt. Le nom est né d’une blague avec son parfumeur.", "price": 75, "currency": "USD" },
    { "kind": "line", "text": "Une culotte de la reine Victoria (2008)", "story": "Le tour de taille faisait 127 cm. Estimée à 500 livres, elle est partie chez un acheteur canadien.", "price": 4500, "currency": "GBP" },
    { "kind": "line", "text": "La bague en or de Hugh Hefner, avec un compartiment secret pour une pilule de Viagra (2018)", "story": "La pilule était fournie avec.", "price": 22400, "currency": "USD" },
    { "kind": "line", "text": "Le calcul rénal de l’acteur William Shatner (2006)", "story": "Un casino en ligne l’a acheté. L’argent est allé à une association qui construit des maisons.", "price": 25000, "currency": "USD" },
    { "kind": "line", "text": "Le maillot de bain que portait Daniel Craig en James Bond dans ‘Casino Royale’ (2012)", "story": "Le bleu, celui de la sortie de l’eau. On en attendait 5 000 livres au plus.", "price": 44450, "currency": "GBP" },
    { "kind": "line", "text": "Un bikini doré porté par Carrie Fisher en princesse Leia sur le tournage du ‘Retour du Jedi’ (2024)", "story": "Carrie Fisher détestait le porter.", "price": 175000, "currency": "USD" },
    { "kind": "line", "text": "Une boîte de ‘Merde d’artiste’ de l’artiste italien Piero Manzoni (2016)", "story": "Il en a fait 90 en 1961 et les vendait à leur poids en or : 30 grammes.", "price": 275000, "currency": "EUR" },
    { "kind": "line", "text": "‘My Bed’, l’œuvre de Tracey Emin : son propre lit défait (2014)", "story": "Avec bouteilles de vodka vides, mégots et sous-vêtements portés. En 2000, il avait coûté 150 000 livres.", "price": 2546500, "currency": "GBP" },
    { "kind": "line", "text": "‘America’, les toilettes en or massif de Maurizio Cattelan, en état de marche (2025)", "story": "101 kilos d’or. Il n’y a eu qu’une seule offre, à peine au-dessus de la valeur de l’or.", "price": 12110000, "currency": "USD" },
    { "kind": "line", "text": "L’adresse Internet sex.com (2010)", "story": "Dans les années 90, elle a été volée à son propriétaire grâce à une fausse lettre.", "price": 13000000, "currency": "USD" },
  ],
  // The lines in the box of Light the Fuse: who drinks, the slowest at an everyday thing, what the whole table does,
  // and rules that hold until the next one.
  fireworks: {
    who: [
      "Tous ceux qui portent quelque chose qui brille",
      "Tous ceux qui sont en noir",
      "Tous ceux dont le téléphone est sur la table",
      "Tous ceux qui ont regardé l’heure depuis moins d’une heure",
      "Tous ceux qui sont arrivés en retard",
      "Tous ceux qui ont lâché leur résolution de l’an dernier",
      "Tous ceux qui se sont inscrits à la salle cette année",
      "Tous ceux qui ont renversé quelque chose ce soir",
      "Tous ceux qui ont déjà dormi avant minuit un 31 décembre",
      "Tous ceux dont le sapin est encore debout",
      "Tous ceux qui ont envoyé un message pendant le jeu",
      "Tous ceux qui ont brûlé un plat cette année",
      "Tous ceux qui ont acheté un truc jamais utilisé cette année",
      "Tous ceux qui sont nés au premier semestre",
      "Tous ceux qui ont déjà pris une photo ce soir",
      "Tous ceux qui déjeunent en famille demain",
      "Tous ceux qui ont mangé plus de six huîtres ce soir",
      "Tous ceux qui ont déjà embrassé quelqu’un à minuit",
      "Tous ceux qui ont perdu un parapluie cette année",
      "Tous ceux qui connaissent « Ce n’est qu’un au revoir » par cœur",
    ],
    last: [
      "La dernière personne à toucher le sol",
      "La dernière personne à lever son verre",
      "La dernière personne à crier « Bonne année ! »",
      "La dernière personne à montrer la porte",
      "La dernière personne à mettre la main sur la tête",
      "La dernière personne à toucher du doré",
      "La dernière personne à toucher du vert",
      "La dernière personne à taper trois fois des mains",
      "La dernière personne à se cacher les yeux",
      "La dernière personne à brandir une serviette",
      "La dernière personne à imiter une fusée",
      "La dernière personne à retourner son téléphone",
      "La dernière personne à prendre une main",
      "La dernière personne à montrer qui a allumé la fusée",
      "La dernière personne à se lever",
      "La dernière personne à regarder le plafond",
    ],
    together: [
      "Trinquez avec quelqu’un de nouveau ce soir",
      "Bras dessus, bras dessous avec la personne d’à côté",
      "Tous le verre dans la mauvaise main",
      "Les yeux dans les yeux avec la personne d’en face",
      "L’un après l’autre, comme une ola autour de la table",
      "Tout le monde debout",
      "Dites « santé » dans une autre langue",
      "Un câlin à la personne à ta gauche",
      "Le verre le plus haut possible",
      "Change de place avec quelqu’un",
      "Tous les yeux fermés",
      "Trinquez sous la table",
      "Choisis quelqu’un et buvez pile en même temps",
      "Tous sur une jambe",
      "Remercie quelqu’un ici pour cette année",
      "Trinquez le bras bien tendu",
      "Un toast à quelqu’un qui n’est pas là ce soir",
      "Tous le plus près possible de la table",
    ],
    rule: [
      "Personne ne dit « année »",
      "Plus aucun prénom",
      "Le verre dans la main gauche, toujours",
      "Interdit de montrer du doigt",
      "Personne ne dit « boire »",
      "Pas de téléphone, même pour l’heure",
      "Dire « trois, deux, un » avant d’allumer une fusée",
      "Personne ne dit « oui »",
      "Pas de gros mots",
      "Interdit de demander l’heure",
      "Trinquer avec quelqu’un avant chaque gorgée",
    ],
  },
};

import type { Course } from '@/types';
import type { CourseChapter, CourseModule, CoursePedagogicalContent } from '@/types/pedagogy';

/**
 * Calibre la durée totale d'un cours en heures d'apprentissage réelles.
 */
export function calculateCalibratedHours(course: Course): number {
  if (course.duration_hours && course.duration_hours > 0) {
    return course.duration_hours;
  }
  if (course.duration_days && course.duration_days > 0) {
    return Math.round(course.duration_days * 8 * 10) / 10;
  }
  return 8; // Défaut : 1 journée standard (8 heures)
}

/**
 * Détermine le cadre réglementaire applicable selon la formation.
 */
function detectRegulatoryFramework(course: Course): string {
  if (course.framework === 'industry') {
    return 'Réglementation Industrielle & Offshore (HSE / IMCA / OPITO / NEBOSH / ISO)';
  }
  if (course.imo_number) {
    return `Convention Internationale STCW 1978 telle que modifiée (Règle IMO ${course.imo_number})`;
  }
  const name = course.name.toLowerCase();
  if (name.includes('mlc') || name.includes('cook') || name.includes('catering')) {
    return 'Convention du Travail Maritime MLC 2006 (OIT) & Code STCW';
  }
  if (name.includes('ism') || name.includes('isps') || name.includes('audit')) {
    return 'Code International de Gestion de la Sécurité (Code ISM / Code ISPS) & SOLAS';
  }
  return 'Convention Internationale STCW 1978 telle que modifiée & Réglementation Maritime Internationale';
}

/**
 * Génère des objectifs pédagogiques généraux conformes à la taxonomie maritime.
 */
function generateGeneralObjectives(course: Course, totalHours: number): string[] {
  return [
    `Maîtriser les exigences réglementaires et les protocoles internationaux spécifiques à « ${course.name} » (${totalHours}h de formation certifiante).`,
    'Identifier, évaluer et maîtriser les risques opérationnels, humains et environnementaux en milieu marin.',
    'Appliquer avec rigueur les procédures d’urgence, de sauvegarde de la vie humaine et de signalement à bord.',
    'Démontrer les compétences pratiques et théoriques requises par l’Autorité Maritime pour l’exercice des fonctions visées.',
  ];
}

/**
 * Thématiques modulaires maritimes intelligentes selon le domaine du cours.
 */
interface ModuleBlueprint {
  title: string;
  desc: string;
  objectives: string[];
  topics: { title: string; points: string[]; text: string }[];
}

function getBlueprintsForCourse(course: Course, moduleCount: number): ModuleBlueprint[] {
  const name = course.name.toLowerCase();
  const cat = course.category.toLowerCase();

  // Détection du profil thématique
  const isSafetyOrSurvival = name.includes('survival') || name.includes('survie') || name.includes('safety') || name.includes('sauvetage') || name.includes('pst') || name.includes('pscrb');
  const isFireFighting = name.includes('fire') || name.includes('incendie') || name.includes('fighting');
  const isMedicalOrFirstAid = name.includes('first aid') || name.includes('secours') || name.includes('medical');
  const isEngine = name.includes('engine') || name.includes('motor') || name.includes('oiler') || name.includes('machine') || cat.includes('engine');
  const isDeck = name.includes('deck') || name.includes('navigat') || name.includes('passerelle') || name.includes('seaman') || cat.includes('deck');
  const isSecurity = name.includes('security') || name.includes('sûreté') || name.includes('isps') || name.includes('designated');
  const isHseAuditing = name.includes('ism') || name.includes('auditor') || name.includes('iso') || name.includes('nebosh') || cat.includes('hse');

  let basePool: ModuleBlueprint[] = [];

  if (isFireFighting) {
    basePool = [
      {
        title: 'Principes fondamentaux de la combustion et dynamique des incendies à bord',
        desc: 'Compréhension de la chimie du feu, des sources d’inflammation et des mécanismes de propagation en espace confiné maritime.',
        objectives: ['Analyser le tétraèdre du feu', 'Classifier les types d’incendies maritimes (Classes A, B, C, D, F)', 'Identifier les dangers des gaz toxiques et de la fumée en cloisonnement naval'],
        topics: [
          {
            title: 'Chimie du feu naval et comportement des matériaux à bord',
            points: ['Triangle et tétraèdre du feu : combustible, comburant, énergie d’activation, réaction en chaîne', 'Propriétés thermiques des cloisons acier et aluminium navales', 'Phénomènes de flashover et backdraft dans les emménagements navals'],
            text: `À bord d'un navire en mer, l'incendie constitue l'une des urgences les plus redoutées car l'équipage ne peut compter sur aucun secours extérieur immédiat. La maîtrise de la dynamique thermique et des mécanismes de transfert calorifique (conduction à travers les ponts et cloisons en acier, convection dans les conduits de ventilation et rayonnement direct) est indispensable pour anticiper la propagation du sinistre.\n\nL'analyse rigoureuse des classes de feu selon la norme maritime internationale impose de proscrire formellement l'utilisation d'eau en jet plein sur un foyer d'hydrocarbures (Classe B) ou sur des installations électriques sous tension (Classe C), sous peine d'explosion de vapeur (boil-over) ou d'électrocution mortelle.`,
          },
          {
            title: 'Détection précoce et systèmes d’alarme incendie maritimes',
            points: ['Détecteurs optiques de fumée, thermovélocimétriques et à flamme UV/IR', 'Boucles de détection adressables et centrale de sécurité passerelle', 'Procédures d’armement et levée de doute par l’équipe de sécurité'],
            text: `La rapidité de détection conditionne directement l'efficacité de la riposte. Les navires modernes sont équipés d'un réseau centralisé de détection automatique d'incendie relié à la passerelle de navigation et au poste central sécurité (PCS). Dès déclenchement d'une alarme sur un panneau de secteur, la procédure opérationnelle standardisée impose une levée de doute immédiate par un binôme équipé tout en préparant l'alerte générale de l'équipage.`,
          },
        ],
      },
      {
        title: 'Équipements de protection individuelle et appareils respiratoires autonomes (ARI)',
        desc: 'Mise en œuvre des tenues d’attaque, appareils respiratoires autonomes (ARI / SCBA) et protocoles de binôme.',
        objectives: ['Maîtriser les vérifications pré-engagement d’un ARI', 'Appliquer les règles d’engagement en binôme de sécurité', 'Calculer l’autonomie en air comprimé sous contrainte physique'],
        topics: [
          {
            title: 'L’appareil respiratoire isolant (ARI / SCBA) : contrôle et sécurité',
            points: ['Contrôle de haute et moyenne pression (test d’étanchéité et sifflet d’alarme)', 'Calcul de la consommation d’air (règle des 1/3 pour repli de sécurité)', 'Communication et liaison de sécurité par ligne de vie'],
            text: `L'engagement dans une zone enfumée ne s'effectue jamais isolément. Le binôme d'attaque doit procéder au contrôle croisé mutuel avant pénétration : vérification de la pression de la bouteille (minimum 80% de la pression de service, soit environ 240 bars sur une bouteille 300 bars), test d'étanchéité du masque facial en dépression, et bon fonctionnement du manodétendeur.\n\nLa ligne de vie munie de signaux conventionnels de traction permet d'assurer un guidage tactile infaillible même en cas de visibilité nulle.`,
          },
        ],
      },
      {
        title: 'Tactiques d’extinction, réseaux d’incendie et installations fixes',
        desc: 'Exploitation des lances d’incendie, mousses à haut foisonnement, systèmes CO2 haute pression et brouillard d’eau (Hi-Fog).',
        objectives: ['Mettre en œuvre les lances à débit variable en jet diffusé d’attaque', 'Appliquer le protocole de noyage au CO2 d’un local machines', 'Prévenir la perte de stabilité par accumulation d’eau d’extinction (effet de carène liquide)'],
        topics: [
          {
            title: 'Installations fixes d’extinction et protocole d’évacuation CO2',
            points: ['Procédure stricte de confinement et arrêt des ventilations / volets coupe-feu', 'Comptage nominatif de l’équipage avant largage du gaz', 'Délai d’alarme sonore et visuelle pré-décharge pour évacuation totale'],
            text: `Le déclenchement d'un système fixe d'extinction par gaz inerte ou dioxyde de carbone (CO2) dans un compartiment machine constitue une décision d'une gravité exceptionnelle relevant de l'autorité directe du Capitaine. L'asphyxie létale provoquée par le CO2 impose un appel nominatif physique rigoureux de l'ensemble de l'équipage avant d'armer les commandes de déclenchement.\n\nDe surcroît, lors de l'emploi des lances à eau, le chef de bordée doit surveiller en permanence le niveau d'assèchement des ponts : l'accumulation d'eau libre sur les ponts supérieurs engendre un effet de carène liquide destructeur susceptible de chavirer le navire.`,
          },
        ],
      },
    ];
  } else if (isSafetyOrSurvival) {
    basePool = [
      {
        title: 'Règles de sécurité fondamentales et situations d’urgence en mer',
        desc: 'Organisation de la sécurité à bord, rôle d’appel, signaux d’alerte et psychologie de la survie.',
        objectives: ['Comprendre l’organisation du rôle de rassemblement (Muster List)', 'Reconnaître instantanément les signaux sonores d’urgence', 'Gérer le stress et maintenir la cohésion du groupe en avarie'],
        topics: [
          {
            title: 'Le rôle de rassemblement et les consignes d’abandon',
            points: ['Signal d’abandon du navire : 7 sons brefs suivis d’un son long', 'Fonctions assignées à chaque membre d’équipage selon son numéro de rôle', 'Équipements individuels à emporter (brassière, combinaison, vêtements chauds)'],
            text: `Chaque membre du personnel embarqué se voit attribuer dès son arrivée à bord un poste d'embarquement précis consigné sur le tableau d'affichage de sa cabine et sur le rôle d'appel général. À l'audition du signal d'alarme générale (7 coups brefs et un coup prolongé émis par le sifflet du navire et le réseau d'alarme sonore), chaque marin doit revêtir des vêtements chauds en laine ou matière isolante, enfiler sa combinaison d'immersion ou sa brassière de sauvetage certifiée SOLAS, et se rendre sans précipitation à son point de rassemblement désigné.`,
          },
        ],
      },
      {
        title: 'Embarcations de sauvetage et radeaux de survie pneumatiques',
        desc: 'Mise à l’eau, largage sous bossoirs, dispositifs hydrostatiques de dégagement et armement réglementaire.',
        objectives: ['Maîtriser le fonctionnement des largueurs hydrostatiques Hammar', 'Piloter et manœuvrer une embarcation de sauvetage motorisée', 'Utiliser les rations de survie, eau douce et matériel de signalisation pyrotechnique'],
        topics: [
          {
            title: 'Déploiement des radeaux de sauvetage et survie prolongée',
            points: ['Mécanisme du crochet largueur hydrostatique en immersion automatique (profondeur 1,5 à 4 mètres)', 'Dégagement de la bosse de déclenchement et gonflement par gaz CO2/N2', 'Actionnement de l’ancre flottante pour limiter la dérive et stabiliser l’embarcation'],
            text: `Le radeau de sauvetage SOLAS est conditionné dans un conteneur rigide maintenu par une sangle reliée à un largueur hydrostatique. Si le navire sombre avant que l'équipage n'ait pu libérer le conteneur, la pression de l'eau à une profondeur comprise entre 1,50 m et 4 m sectionne automatiquement le maillon fusible, permettant au radeau de remonter en surface et de se gonfler spontanément.\n\nUne fois à bord, le chef de radeau doit immédiatement larguer l'ancre flottante afin de réduire la vitesse de dérive, fermer les accès pour limiter l'hypothermie, et répartir les rations d'eau douce selon le protocole de survie : aucune consommation durant les premières 24 heures pour économiser le métabolisme rénal.`,
          },
        ],
      },
      {
        title: 'Hypothermie, sauvetage par hélicoptère et moyens pyrotechniques',
        desc: 'Prévention du choc thermique, techniques de nage groupée (HELP et Huddle) et hélitreuillage sécurisé.',
        objectives: ['Adopter la posture HELP (Heat Escape Lessening Posture)', 'Manier en toute sécurité fusées parachutes, feux à main et fumigènes', 'Collaborer sans risque avec l’hélicoptère de sauvetage en mer'],
        topics: [
          {
            title: 'Lutte contre l’hypothermie et postures de sauvegarde',
            points: ['Zones critiques de déperdition calorifique : aine, aisselles, nuque', 'Posture HELP individuelle et posture de groupe en grappe (Huddle)', 'Interdiction de toucher le câble d’hélitreuillage avant contact avec l’eau (décharge statique)'],
            text: `Dans l'eau de mer à 10°C, le temps de survie d'un individu sans protection thermique est limité à moins d'une heure. L'adoption immédiate de la position de protection thermique HELP (bras serrés contre le thorax, cuisses repliées protégeant les organes vitaux et l'aine) réduit de plus de 50% les pertes calorifiques.\n\nEn cas d'opération de secours par aéronef, il est vital de laisser le câble de treuillage toucher l'eau avant de le saisir, afin d'évacuer la charge électrostatique considérable générée par le rotor de l'hélicoptère.`,
          },
        ],
      },
    ];
  } else if (isMedicalOrFirstAid) {
    basePool = [
      {
        title: 'Évaluation primaire de la victime et bilan vital en environnement maritime',
        desc: 'Méthodologie ABCDE, dégagement d’urgence, évaluation de l’état de conscience et réanimation cardio-pulmonaire.',
        objectives: ['Réaliser le bilan vital en moins de 60 secondes', 'Pratiquer la réanimation cardio-pulmonaire (RCP) et utiliser le DAE à bord', 'Placer une victime inconsciente qui respire en Position Latérale de Sécurité (PLS)'],
        topics: [
          {
            title: 'Bilan d’urgence ABCDE et réanimation cardio-pulmonaire (RCP)',
            points: ['Airway (voies aériennes), Breathing (ventilation), Circulation, Disability (neurologie), Exposure', 'Protocole 30 compressions thoraciques / 2 insufflations à une fréquence de 100-120/min', 'Utilisation du défibrillateur automatisé externe (DAE) en milieu humide'],
            text: `L'isolement en mer impose à tout marin désigné pour les premiers secours une rigueur clinique sans faille. L'approche systématique ABCDE permet de ne négliger aucune détresse vitale immédiate. En présence d'un arrêt cardio-respiratoire avéré, le massage cardiaque externe précoce (dépression du sternum de 5 à 6 cm chez l'adulte à un rythme de 100 à 120 compressions par minute) associé à la défibrillation précoce augmente drastiquement les chances de survie.\n\nAvant de délivrer un choc électrique avec le DAE à bord, l'opérateur doit s'assurer que le pont métallique entourant la victime est sec et que personne n'est en contact physique direct avec elle.`,
          },
        ],
      },
      {
        title: 'Traumatologie maritime, hémorragies et contentions d’urgence',
        desc: 'Garrots tourniquet maritimes, pansements compressifs, fractures et immobilisations sur plan dur naval.',
        objectives: ['Poser un garrot tactique face à une hémorragie cataclysmique', 'Immobiliser un rachis avec collier cervical et civière coquille', 'Traiter les traumatismes crâniens consécutifs aux mouvements de houle'],
        topics: [
          {
            title: 'Contrôle des hémorragies massives et immobilisation sur civière',
            points: ['Pose du garrot tourniquet : pose haute, serrage jusqu’à arrêt du saignement, notation de l’heure', 'Prévention du syndrome de compression et prise en charge des plaies complexes', 'Fixation sur civière Neil Robertson pour évacuation par écoutille ou treuil'],
            text: `Les chutes de hauteur et les écrasements dans les compartiments machines ou sur le pont de manœuvre occasionnent fréquemment des polytraumatismes avec hémorragies exsangues. Face à un saignement artériel en jet, la pose immédiate d'un garrot tactique en amont de la blessure prime sur tout autre geste.\n\nPour évacuer une victime immobilisée à travers les descentes étroites et passages verticaux d'un navire, la civière semi-rigide Neil Robertson est le standard obligatoire de la marine marchande.`,
          },
        ],
      },
      {
        title: 'Consultation médicale télégraphique (TMAS) et pharmacie de bord',
        desc: 'Protocole d’appel au Centre de Consultation Médicale Maritime (CCMM), dotation médicale de bord (Dotation A, B, C) et administration sous contrôle médical.',
        objectives: ['Rédiger un message médical standardisé pour le médecin régulateur', 'Localiser et inventorier la dotation médicale de bord selon la réglementation', 'Administrer des antalgiques majeurs et solutés selon prescription radiotéléphonique'],
        topics: [
          {
            title: 'Téléconsultation médicale en mer (TMAS / CCMM)',
            points: ['Structure du message d’anamnèse : antécédents, constantes vitales chiffrées, symptômes évolutifs', 'Règles de prescription radio : relecture croisée obligatoire des posologies', 'Documentation médicolégale dans le journal de bord sanitaire'],
            text: `En vertu des conventions internationales, chaque navire marchand a accès 24h/24 et 7j/7 aux services de téléconsultation médicale en mer (TMAS - Telemedical Maritime Advice Service). L'officier en charge des soins doit transmettre un recueil exhaustif des constantes vitales (pression artérielle, fréquence cardiaque, saturation pulsée en oxygène SpO2, température tympanique, échelle de douleur EVA).\n\nToute administration de médicament soumis à prescription doit faire l'objet d'une confirmation formelle par le médecin régulateur et d'une consignation inaltérable dans le registre médical du bord.`,
          },
        ],
      },
    ];
  } else if (isEngine) {
    basePool = [
      {
        title: 'Sécurité d’exploitation et maintenance des installations de propulsion navale',
        desc: 'Surveillance des moteurs diesel principaux, circuits auxiliaires, vapeur et générateurs électriques.',
        objectives: ['Assurer le quart machine conformément à la convention STCW section A-III/4', 'Surveiller les paramètres thermodynamiques (températures, pressions, débits d’huile)', 'Appliquer les consignes de sécurité lors du soutage (bunkering) et transfert d’hydrocarbures'],
        topics: [
          {
            title: 'Conduite du quart machine et rondes de sécurité',
            points: ['Vérification des niveaux des carters, caisses de décantation et séparateurs de combustible', 'Surveillance des gaz d’échappement et détection des fuites haute pression', 'Gestion des alarmes et basculement automatique des auxiliaires de sécurité'],
            text: `Le quart machine exige une vigilance constante quant à la stabilité des paramètres thermodynamiques des moteurs principaux et des groupes électrogènes de bord. Une chute brutale de pression d'huile de graissage ou une élévation anormale de température d'un palier de vilebrequin impose l'intervention immédiate selon les procédures de sauvegarde du constructeur afin de prévenir un grippage catastrophique.\n\nLe carnet de quart machine doit consigner chaque changement d'allure, chaque transfert de combustible et toutes les interventions d'entretien préventif.`,
          },
        ],
      },
      {
        title: 'Prévention de la pollution marine et conformité MARPOL en salle des machines',
        desc: 'Exploitation du séparateur d’eau mazouteuse (15 ppm), registre des hydrocarbures (Partie I) et gestion des déchets.',
        objectives: ['Maîtriser le fonctionnement de l’équipement filtrant les eaux de cale (15 ppm OWS)', 'Renseigner le registre des hydrocarbures sans rature ni omission', 'Appliquer les procédures de vidange et de transfert des boues d’épuration (sludge)'],
        topics: [
          {
            title: 'Séparateurs d’eaux de cale et respect de l’Annexe I de MARPOL',
            points: ['Seuil légal de rejet en mer : strictement inférieur à 15 ppm d’hydrocarbures', 'Dispositif d’arrêt automatique en cas de dépassement (bilge alarm 15 ppm)', 'Consignation rigoureuse des rejets dans l’Oil Record Book Part I'],
            text: `L'annexe I de la Convention MARPOL interdit formellement tout rejet d'effluents mazouteux à la mer, sauf sous contrôle strict d'un séparateur d'eau de cale homologué garantissant une teneur inférieure à 15 parties par million (ppm) et à condition que le navire fasse route hors des zones spéciales protégées.\n\nToute manœuvre de pompage, d'incinération ou de dépôt à terre des résidus d'hydrocarbures doit être immédiatement enregistrée dans le Registre des Hydrocarbures (Oil Record Book), sous peine de poursuites pénales internationales lourdes contre le Chef Mécanicien et le Capitaine.`,
          },
        ],
      },
      {
        title: 'Systèmes de tuyauteries, automatismes, pompes et sécurité électrique navale',
        desc: 'Exploitation des circuits hydrauliques, compresseurs d’air de lancement, tableaux électriques principaux et consignation LOTO.',
        objectives: ['Identifier et tracer les circuits de ballast, d’incendie et d’assèchement', 'Mettre en sécurité une installation électrique selon la procédure LOTO (Lockout/Tagout)', 'Assurer le maintien en pression de l’air de démarrage moteur'],
        topics: [
          {
            title: 'Procédures de consignation et sécurité électrique haute tension à bord',
            points: ['Procédure LOTO en 5 étapes : séparation, condamnation, vérification d’absence de tension (VAT), mise à la terre, balisage', 'Dangers des arcs électriques et port des équipements isolants 1000V/HT', 'Gestion des génératrices en parallèle et répartition de charge'],
            text: `En environnement marin, la conductivité accrue causée par l'humidité saline majore considérablement le risque d'accident électrique mortel. Avant toute intervention sur un auxiliaire moteur ou une pompe, l'officier mécanicien doit appliquer scrupuleusement la procédure de consignation LOTO : verrouillage physique du disjoncteur par cadenas individuel, pose d'une étiquette d'avertissement nominative, et vérification d'absence de tension (VAT) avec un appareil vérifié avant et après mesure.`,
          },
        ],
      },
    ];
  } else if (isHseAuditing) {
    basePool = [
      {
        title: 'Cadre normatif et gouvernance de la sécurité maritime (Code ISM / ISO / HSE)',
        desc: 'Architecture du Système de Gestion de la Sécurité (SGS / SMS), politique de la compagnie et responsabilités statutaires.',
        objectives: ['Interpréter les exigences du Code ISM et des normes ISO 45001 / 14001', 'Distinguer les responsabilités de la Personne Désignée à Terre (DPA) et du Capitaine', 'Identifier les non-conformités majeures et les observations lors des audits'],
        topics: [
          {
            title: 'Le Système de Gestion de la Sécurité (SMS) et le rôle de la DPA',
            points: ['Liaison directe garantie entre la direction générale de la compagnie et le navire', 'Contrôle des procédures d’exploitation courante et de maintenance critique', 'Délivrance et maintien du Document de Conformité (DOC) et du Certificat de Gestion de la Sécurité (SMC)'],
            text: `Le Code international de gestion pour la sécurité de l'exploitation des navires et la prévention de la pollution (Code ISM) impose à chaque compagnie maritime d'instaurer, de documenter et de maintenir un Système de Gestion de la Sécurité (SMS). La Personne Désignée à Terre (DPA - Designated Person Ashore) dispose d'un accès direct au plus haut niveau de direction pour garantir les ressources nécessaires au maintien de la sécurité à bord.\n\nTout manquement susceptible de compromettre directement la sécurité du personnel ou de l'environnement constitue une Non-Conformité Majeure entraînant la suspension des titres de navigation du navire.`,
          },
        ],
      },
      {
        title: 'Méthodologie d’audit interne et techniques d’investigation à bord',
        desc: 'Planification d’audit, techniques d’entretien avec l’équipage, échantillonnage de preuves et traçabilité documentaire.',
        objectives: ['Construire un plan d’audit rigoureux adapté aux opérations du navire', 'Mener des entretiens bienveillants et rigoureux avec tous les rangs d’équipage', 'Recueillir des preuves objectives tangibles sans perturber la sécurité des opérations'],
        topics: [
          {
            title: 'Conduite de l’audit interne : recueil de preuves objectives',
            points: ['Réunion d’ouverture avec le Capitaine et les chefs de service', 'Triangulation des preuves : observation directe, vérification documentaire, interrogatoire du personnel', 'Rédaction impartiale des fiches de non-conformités basées sur des critères mesurables'],
            text: `L'auditeur interne maritime n'a pas pour mission de sanctionner mais d'évaluer la conformité et l'efficacité pratique du SMS face aux réalités d'exploitation en mer. La triangulation des preuves (confronter la consigne écrite du manuel, l'observation sur le pont ou en machine, et la réponse spontanée de l'opérateur) permet de distinguer un oubli ponctuel d'une défaillance systémique de formation ou d'organisation du travail.`,
          },
        ],
      },
      {
        title: 'Gestion des risques, analyse des accidents et actions correctives (CAPA)',
        desc: 'Évaluation proactive des risques (HAZID/HAZOP), analyse causale (méthode de l’arbre des causes) et suivi des actions correctives.',
        objectives: ['Analyser un événement indésirable maritime par la méthode des 5 Pourquoi et l’arbre des causes', 'Formuler des actions correctives et préventives (CAPA) pérennes', 'Évaluer l’efficacité des mesures post-implémentation'],
        topics: [
          {
            title: 'Analyse d’accidents et plans d’actions correctives (CAPA)',
            points: ['Dépassement de la faute individuelle pour identifier les facteurs organisationnels sous-jacents', 'Formulation d’actions SMART : Spécifiques, Mesurables, Atteignables, Réalistes, Temporellement définies', 'Clôture formelle des non-conformités après validation des éléments probants'],
            text: `La culture juste (Just Culture) prônée par l'industrie maritime moderne considère que les erreurs humaines résultent presque toujours de défaillances latentes du système (fatigue excessive, outillage inadapté, procédures ambiguës, pression commerciale). Le plan d'actions correctives (CAPA) validé lors de la réunion de clôture engage formellement la compagnie à éradiquer la cause racine du problème et non seulement ses symptômes apparents.`,
          },
        ],
      },
    ];
  } else {
    // Tronc commun maritime général pour les autres formations
    basePool = [
      {
        title: `Fondements réglementaires et opérationnels : ${course.name}`,
        desc: `Cadre normatif international, responsabilités à bord et conformité réglementaire de la formation ${course.name}.`,
        objectives: ['Comprendre les textes réglementaires applicables', 'Identifier les rôles et obligations de l’équipage', 'Mettre en œuvre les bonnes pratiques maritimes reconnues'],
        topics: [
          {
            title: 'Exigences réglementaires et obligations maritimes',
            points: ['Conventions applicables et recommandations IMO', 'Responsabilité de l’équipage et chaîne de commandement', 'Documentation obligatoire et tenue des registres de bord'],
            text: `La formation certifiante « ${course.name} » s'inscrit dans le cadre strict des réglementations maritimes internationales édictées par l'Organisation Maritime Internationale (OMI) et l'Autorité Maritime de référence. La sécurité de la navigation, la protection de la vie humaine en mer et la préservation de l'environnement marin imposent que chaque officier et marin maîtrise parfaitement les protocoles techniques et les critères de conformité applicables à ses fonctions.`,
          },
        ],
      },
      {
        title: 'Mise en œuvre technique, analyse des risques et procédures opérationnelles',
        desc: 'Procédures pas à pas, checklists opérationnelles et gestion proactive des aléas en mer.',
        objectives: ['Appliquer les checklists de sécurité avant chaque manœuvre', 'Analyser les risques critiques spécifiques à l’activité', 'Réagir efficacement face aux défaillances techniques'],
        topics: [
          {
            title: 'Procédures standardisées et maîtrise des opérations critiques',
            points: ['Checklists de pré-démarrage et vérifications d’intégrité', 'Communication claire en circuit fermé (Closed-Loop Communication)', 'Mesures de prévention des accidents et équipements de protection individuelle'],
            text: `En milieu maritime hostile, la répétition méthodique de checklists standardisées constitue la première ligne de défense contre l'erreur humaine. La communication opérationnelle en passerelle et en machine doit obligatoirement s'effectuer en boucle fermée (répétition mot à mot de l'ordre reçu avant exécution) afin d'éliminer toute ambiguïté dans la chaîne de commandement maritime.`,
          },
        ],
      },
      {
        title: 'Gestion des urgences, retours d’expérience et perfectionnement continu',
        desc: 'Protocoles de crise, communication avec les secours et synthèse des compétences certifiantes.',
        objectives: ['Exécuter les manœuvres d’urgence coordonnées', 'Débriefer un exercice opérationnel de sécurité', 'Valider l’ensemble des compétences requises pour la délivrance du titre'],
        topics: [
          {
            title: 'Gestion des avaries et maintien de la sécurité collective',
            points: ['Déclenchement des alertes et liaison avec les centres de coordination (MRCC)', 'Coordination de l’équipe d’intervention et sauvegarde des vies', 'Évaluation sommative des compétences acquises'],
            text: `L'aboutissement de la formation « ${course.name} » réside dans la capacité démontrée du stagiaire à agir avec sang-froid, méthode et précision sous contrainte opérationnelle. La coordination avec le centre de secours en mer (MRCC) et la maîtrise des manœuvres de sauvegarde garantissent la sécurité durable du navire et de son équipage.`,
          },
        ],
      },
    ];
  }

  // Si le cours nécessite plus de modules en raison d'une longue durée (ex: 40h ou 80h)
  const result: ModuleBlueprint[] = [];
  for (let i = 0; i < moduleCount; i++) {
    const template = basePool[i % basePool.length];
    const cycle = Math.floor(i / basePool.length);
    const suffix = cycle > 0 ? ` (Partie approfondie ${cycle + 1})` : '';

    result.push({
      title: `${template.title}${suffix}`,
      desc: template.desc,
      objectives: template.objectives,
      topics: template.topics.map((t, idx) => ({
        title: `${t.title}${cycle > 0 ? ` - Niveau ${cycle + 1}.${idx + 1}` : ''}`,
        points: t.points,
        text: t.text,
      })),
    });
  }

  return result;
}

/**
 * Génère l'intégralité du contenu pédagogique structuré d'un cours,
 * rigoureusement calibré sur sa durée exacte (jours et heures).
 */
export function generateCoursePedagogicalContent(
  course: Course,
  actorEmail: string
): CoursePedagogicalContent {
  const totalHours = calculateCalibratedHours(course);

  // Détermination du nombre de modules proportionnels à la durée exacte :
  // ≤ 4h   -> 2 modules (2h / module)
  // 8h     -> 3 modules (~2.7h / module)
  // 16h    -> 4 modules (4h / module)
  // 24h    -> 5 modules (~4.8h / module)
  // 32-40h -> 6 à 8 modules (5h / module)
  // > 40h  -> 8 à 12 modules
  let moduleCount = 3;
  if (totalHours <= 4) moduleCount = 2;
  else if (totalHours <= 8) moduleCount = 3;
  else if (totalHours <= 16) moduleCount = 4;
  else if (totalHours <= 24) moduleCount = 5;
  else if (totalHours <= 40) moduleCount = Math.min(8, Math.max(5, Math.round(totalHours / 5)));
  else moduleCount = Math.min(12, Math.round(totalHours / 7));

  const blueprints = getBlueprintsForCourse(course, moduleCount);
  const hoursPerModule = Math.round((totalHours / moduleCount) * 10) / 10;

  const modules: CourseModule[] = blueprints.map((bp, index) => {
    const modNumber = index + 1;
    // Répartit la durée du module entre ses chapitres
    const chapterCount = Math.max(2, bp.topics.length);
    const minutesPerChapter = Math.round((hoursPerModule * 60) / chapterCount);

    const chapters: CourseChapter[] = bp.topics.map((t, cIdx) => ({
      id: crypto.randomUUID(),
      title: `Chapitre ${modNumber}.${cIdx + 1} : ${t.title}`,
      duration_minutes: minutesPerChapter,
      content: t.text,
      key_takeaways: t.points,
    }));

    return {
      id: crypto.randomUUID(),
      module_number: modNumber,
      title: `Module ${modNumber} : ${bp.title}`,
      description: bp.desc,
      duration_hours: hoursPerModule,
      objectives: bp.objectives,
      chapters,
      summary: `À l’issue de ce module ${modNumber}, le candidat maîtrise les compétences requises pour « ${bp.title} » et est apte à appliquer ces protocoles en mer.`,
    };
  });

  return {
    course_id: course.id,
    course_name: course.name,
    imo_number: course.imo_number,
    category: course.category,
    duration_days: course.duration_days,
    duration_hours: course.duration_hours,
    total_calibrated_hours: totalHours,
    regulatory_framework: detectRegulatoryFramework(course),
    target_audience: `Officiers, marins, personnel navigant et personnel spécialisé soumis aux obligations de certification pour « ${course.name} ».`,
    prerequisites: [
      'Aptitude médicale physique et mentale à la navigation en mer délivrée par un médecin des gens de mer agréé.',
      'Détention des certificats maritimes de base ou qualification préalable requise pour ce niveau de fonction.',
      'Maîtrise de la langue de travail du bord et du vocabulaire maritime standard (SMCP).',
    ],
    general_objectives: generateGeneralObjectives(course, totalHours),
    modules,
    status: 'draft',
    updated_at: new Date().toISOString(),
    updated_by: actorEmail,
    version: 1,
  };
}

/**
 * Régénère un module individuel avec une nouvelle formulation pédagogique approfondie.
 */
export function regenerateSingleModule(
  course: Course,
  moduleNumber: number,
  durationHours: number
): CourseModule {
  const blueprints = getBlueprintsForCourse(course, 6);
  const bp = blueprints[(moduleNumber - 1) % blueprints.length];
  const chapterCount = Math.max(2, bp.topics.length);
  const minutesPerChapter = Math.round((durationHours * 60) / chapterCount);

  return {
    id: crypto.randomUUID(),
    module_number: moduleNumber,
    title: `Module ${moduleNumber} : ${bp.title}`,
    description: bp.desc,
    duration_hours: durationHours,
    objectives: bp.objectives.map((o) => `${o} (Révision approfondie)`),
    chapters: bp.topics.map((t, cIdx) => ({
      id: crypto.randomUUID(),
      title: `Chapitre ${moduleNumber}.${cIdx + 1} : ${t.title}`,
      duration_minutes: minutesPerChapter,
      content: `${t.text}\n\n[Mise à jour pédagogique & étude de cas opérationnelle] : L'analyse des retours d'expérience (REX) sur des événements de mer récents démontre la nécessité d'une rigueur absolue dans l'application de ces principes opérationnels.`,
      key_takeaways: t.points,
    })),
    summary: `Synthèse actualisée du Module ${moduleNumber} : Maîtrise des protocoles de sécurité et standards de performance maritime.`,
  };
}

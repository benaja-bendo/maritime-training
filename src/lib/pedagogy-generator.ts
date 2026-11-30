import type { Course } from '@/types';
import type { CourseChapter, CourseModule, CoursePedagogicalContent } from '@/types/pedagogy';

// Générateur du contenu pédagogique (onglet « Contenu pédagogique » de /admin).
// Le contenu est affiché aux élèves dans le portail étudiant : il est rédigé en anglais
// britannique, comme le site public (depuis le 2026-11-30). L'interface d'admin reste en français.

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
    return 'Industry & Offshore Regulations (HSE / IMCA / OPITO / NEBOSH / ISO)';
  }
  if (course.imo_number) {
    return `International STCW Convention 1978, as amended (IMO Model Course ${course.imo_number})`;
  }
  const name = course.name.toLowerCase();
  if (name.includes('mlc') || name.includes('cook') || name.includes('catering')) {
    return 'Maritime Labour Convention MLC 2006 (ILO) & STCW Code';
  }
  if (name.includes('ism') || name.includes('isps') || name.includes('audit')) {
    return 'International Safety Management Code (ISM Code / ISPS Code) & SOLAS';
  }
  return 'International STCW Convention 1978, as amended & International Maritime Regulations';
}

/**
 * Génère des objectifs pédagogiques généraux.
 */
function generateGeneralObjectives(course: Course, totalHours: number): string[] {
  return [
    `Master the regulatory requirements and international protocols specific to “${course.name}” (${totalHours} h of certified training).`,
    'Identify, assess and control operational, human and environmental risks in the marine environment.',
    'Rigorously apply emergency, life-saving and reporting procedures on board.',
    'Demonstrate the practical and theoretical competences required by the Maritime Authority for the duties concerned.',
  ];
}

/**
 * Thématiques modulaires selon le domaine du cours.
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
  void isDeck;
  void isSecurity;

  let basePool: ModuleBlueprint[] = [];

  if (isFireFighting) {
    basePool = [
      {
        title: 'Fundamentals of combustion and fire dynamics on board',
        desc: 'Understanding fire chemistry, ignition sources and how fire spreads in confined shipboard spaces.',
        objectives: ['Analyse the fire tetrahedron', 'Classify shipboard fires (Classes A, B, C, D, F)', 'Identify the hazards of toxic gases and smoke in ship compartments'],
        topics: [
          {
            title: 'Fire chemistry and the behaviour of materials on board',
            points: ['Fire triangle and tetrahedron: fuel, oxygen, heat and the chain reaction', 'Thermal properties of steel and aluminium bulkheads', 'Flashover and backdraught in accommodation spaces'],
            text: `At sea, fire is one of the most feared emergencies because the crew cannot rely on any immediate outside help. Understanding heat transfer (conduction through steel decks and bulkheads, convection through ventilation ducts and direct radiation) is essential to anticipate how a fire will spread.\n\nFire classes must be assessed carefully: a solid jet of water must never be used on a hydrocarbon fire (Class B) or on live electrical equipment (Class C), because of the risk of a steam explosion (boil-over) or fatal electrocution.`,
          },
          {
            title: 'Early detection and shipboard fire alarm systems',
            points: ['Optical smoke detectors, rate-of-rise heat detectors and UV/IR flame detectors', 'Addressable detection loops and the bridge fire control panel', 'Alarm acknowledgement and investigation by the fire team'],
            text: `The speed of detection directly determines how effective the response will be. Modern ships have a centralised fire detection network connected to the navigation bridge and the safety control station. As soon as a section panel raises an alarm, the standard procedure requires a two-person team to investigate immediately while the general alarm for the crew is prepared.`,
          },
        ],
      },
      {
        title: 'Personal protective equipment and self-contained breathing apparatus (SCBA)',
        desc: 'Use of firefighter’s outfits, self-contained breathing apparatus and buddy-system protocols.',
        objectives: ['Carry out pre-entry checks on an SCBA', 'Apply the buddy-system rules of engagement', 'Calculate air endurance under physical exertion'],
        topics: [
          {
            title: 'Self-contained breathing apparatus (SCBA): checks and safety',
            points: ['High- and medium-pressure checks (leak test and low-pressure whistle)', 'Air consumption and the one-third rule for a safe withdrawal', 'Communication and safety via the lifeline'],
            text: `Entry into a smoke-filled space is never made alone. The attack team must cross-check each other before entry: cylinder pressure (at least 80% of working pressure, about 240 bar on a 300-bar cylinder), face mask negative-pressure leak test and correct operation of the demand valve.\n\nA lifeline with agreed pull signals provides reliable tactile guidance even with zero visibility.`,
          },
        ],
      },
      {
        title: 'Firefighting tactics, fire mains and fixed installations',
        desc: 'Use of fire hoses and nozzles, high-expansion foam, high-pressure CO2 systems and water mist.',
        objectives: ['Use variable-flow nozzles with a spray pattern for attack', 'Apply the CO2 flooding procedure for an engine room', 'Prevent loss of stability from firefighting water (free surface effect)'],
        topics: [
          {
            title: 'Fixed fire-extinguishing systems and CO2 evacuation procedure',
            points: ['Strict boundary closure: ventilation stopped and fire dampers closed', 'Full head count of the crew before gas release', 'Audible and visual pre-discharge alarm to allow complete evacuation'],
            text: `Releasing a fixed inert gas or carbon dioxide (CO2) system into a machinery space is an exceptionally serious decision taken under the direct authority of the Master. Because CO2 is lethal, a rigorous physical head count of the entire crew is mandatory before the release controls are armed.\n\nWhen water is used, the officer in charge must constantly monitor drainage: free water accumulating on upper decks creates a free surface effect that can capsize the ship.`,
          },
        ],
      },
    ];
  } else if (isSafetyOrSurvival) {
    basePool = [
      {
        title: 'Basic safety rules and emergency situations at sea',
        desc: 'Safety organisation on board, the muster list, alarm signals and the psychology of survival.',
        objectives: ['Understand how the muster list is organised', 'Recognise emergency signals instantly', 'Manage stress and keep the group together during an emergency'],
        topics: [
          {
            title: 'The muster list and abandon-ship instructions',
            points: ['General emergency alarm: seven short blasts followed by one long blast', 'Duties assigned to each crew member according to the muster list', 'Personal equipment to take (lifejacket, immersion suit, warm clothing)'],
            text: `On joining the ship, every person on board is given a specific muster station, shown on the notice in their cabin and on the muster list. On hearing the general emergency alarm (seven short blasts and one prolonged blast on the ship’s whistle and alarm system), each seafarer must put on warm clothing, don an immersion suit or a SOLAS-approved lifejacket, and go calmly to their assigned muster station.`,
          },
        ],
      },
      {
        title: 'Survival craft and inflatable liferafts',
        desc: 'Launching, davit release, hydrostatic release units and required equipment.',
        objectives: ['Understand how a hydrostatic release unit works', 'Handle and manoeuvre a motorised lifeboat', 'Use survival rations, fresh water and pyrotechnic signals'],
        topics: [
          {
            title: 'Deploying liferafts and prolonged survival',
            points: ['Hydrostatic release unit activating automatically between 1.5 and 4 metres', 'Painter line release and inflation with CO2/N2 gas', 'Deploying the sea anchor to reduce drift and stabilise the raft'],
            text: `A SOLAS liferaft is packed in a rigid canister secured by a strap attached to a hydrostatic release unit. If the ship sinks before the crew can free the canister, the water pressure at a depth of 1.5 to 4 metres automatically cuts the weak link, so the raft floats to the surface and inflates.\n\nOnce on board, the person in charge must immediately stream the sea anchor to reduce drift, close the entrances to limit hypothermia and ration fresh water according to the survival protocol: none during the first 24 hours to spare the kidneys.`,
          },
        ],
      },
      {
        title: 'Hypothermia, helicopter rescue and pyrotechnics',
        desc: 'Preventing cold shock, group survival techniques (HELP and huddle) and safe helicopter winching.',
        objectives: ['Adopt the HELP position (Heat Escape Lessening Posture)', 'Handle parachute rockets, hand flares and smoke signals safely', 'Work safely with a rescue helicopter'],
        topics: [
          {
            title: 'Fighting hypothermia and survival postures',
            points: ['Critical heat-loss areas: groin, armpits, neck', 'Individual HELP position and group huddle', 'Never touch the winch cable before it touches the water (static discharge)'],
            text: `In seawater at 10°C, survival time without thermal protection is less than an hour. Adopting the HELP position straight away (arms held against the chest, thighs drawn up to protect the vital organs and groin) reduces heat loss by more than 50%.\n\nDuring a helicopter rescue, the winch cable must be allowed to touch the water before it is grabbed, to discharge the large static charge built up by the rotor.`,
          },
        ],
      },
    ];
  } else if (isMedicalOrFirstAid) {
    basePool = [
      {
        title: 'Primary casualty assessment in the maritime environment',
        desc: 'ABCDE approach, emergency moves, assessment of consciousness and cardiopulmonary resuscitation.',
        objectives: ['Carry out a primary survey in under 60 seconds', 'Perform CPR and use the on-board AED', 'Place an unconscious, breathing casualty in the recovery position'],
        topics: [
          {
            title: 'ABCDE primary survey and cardiopulmonary resuscitation (CPR)',
            points: ['Airway, Breathing, Circulation, Disability, Exposure', '30 chest compressions to 2 rescue breaths at 100–120 per minute', 'Using an automated external defibrillator (AED) in wet conditions'],
            text: `Isolation at sea demands strict clinical discipline from every seafarer designated for first aid. The systematic ABCDE approach ensures no immediate threat to life is missed. In confirmed cardiac arrest, early chest compressions (5 to 6 cm deep in an adult at 100 to 120 per minute) combined with early defibrillation greatly improve the chance of survival.\n\nBefore delivering a shock with the on-board AED, the operator must make sure the metal deck around the casualty is dry and that nobody is touching the casualty.`,
          },
        ],
      },
      {
        title: 'Maritime trauma care, bleeding control and immobilisation',
        desc: 'Tourniquets, pressure dressings, fractures and immobilisation on a rigid stretcher.',
        objectives: ['Apply a tactical tourniquet for catastrophic bleeding', 'Immobilise the spine with a cervical collar and scoop stretcher', 'Manage head injuries caused by the ship’s motion'],
        topics: [
          {
            title: 'Controlling major bleeding and stretcher immobilisation',
            points: ['Tourniquet: apply high, tighten until bleeding stops, note the time', 'Preventing crush syndrome and managing complex wounds', 'Securing the casualty in a Neil Robertson stretcher for evacuation through hatches or by winch'],
            text: `Falls from height and crush injuries in machinery spaces or on deck often cause multiple trauma with severe bleeding. For spurting arterial bleeding, applying a tactical tourniquet above the wound immediately takes priority over everything else.\n\nTo move an immobilised casualty through a ship’s narrow ladders and vertical accesses, the semi-rigid Neil Robertson stretcher is the standard in the merchant navy.`,
          },
        ],
      },
      {
        title: 'Radio medical advice (TMAS) and the ship’s medicine chest',
        desc: 'Calling a Telemedical Maritime Advice Service, the ship’s medical stores (categories A, B, C) and treatment under medical supervision.',
        objectives: ['Write a standard medical message for the doctor ashore', 'Locate and inventory the ship’s medical stores as required by regulations', 'Give strong painkillers and fluids as prescribed by radio'],
        topics: [
          {
            title: 'Medical advice at sea (TMAS)',
            points: ['Structure of the medical history: background, measured vital signs, evolving symptoms', 'Radio prescriptions: mandatory read-back of doses', 'Medico-legal record in the ship’s medical log'],
            text: `Under the international conventions, every merchant ship has 24/7 access to a Telemedical Maritime Advice Service (TMAS). The officer in charge of medical care must report a complete set of vital signs (blood pressure, heart rate, oxygen saturation SpO2, temperature, pain score).\n\nAny prescription-only medicine must be formally confirmed by the doctor and recorded permanently in the ship’s medical log.`,
          },
        ],
      },
    ];
  } else if (isEngine) {
    basePool = [
      {
        title: 'Safe operation and maintenance of marine propulsion plant',
        desc: 'Monitoring main diesel engines, auxiliary systems, steam and electrical generators.',
        objectives: ['Keep an engine-room watch in accordance with STCW section A-III/4', 'Monitor operating parameters (temperatures, pressures, oil flow)', 'Apply safety rules during bunkering and fuel transfers'],
        topics: [
          {
            title: 'Keeping the engine-room watch and safety rounds',
            points: ['Checking sump levels, settling tanks and fuel separators', 'Monitoring exhaust gases and detecting high-pressure leaks', 'Alarm management and automatic changeover of standby auxiliaries'],
            text: `The engine-room watch requires constant attention to the stability of operating parameters on the main engines and generators. A sudden drop in lubricating oil pressure or an abnormal rise in a crankshaft bearing temperature calls for immediate action following the manufacturer’s procedures to prevent a catastrophic seizure.\n\nThe engine-room log must record every change of speed, every fuel transfer and all preventive maintenance.`,
          },
        ],
      },
      {
        title: 'Preventing marine pollution and MARPOL compliance in the engine room',
        desc: 'Operating the oily water separator (15 ppm), the Oil Record Book (Part I) and waste management.',
        objectives: ['Operate the 15 ppm bilge water separator (OWS)', 'Complete the Oil Record Book without errors or omissions', 'Apply procedures for discharging and transferring sludge'],
        topics: [
          {
            title: 'Bilge water separators and MARPOL Annex I',
            points: ['Legal discharge limit at sea: strictly below 15 ppm of oil', 'Automatic stopping device if the limit is exceeded (15 ppm bilge alarm)', 'Accurate recording of discharges in the Oil Record Book Part I'],
            text: `MARPOL Annex I prohibits any discharge of oily effluent at sea, except through an approved bilge water separator guaranteeing an oil content below 15 parts per million (ppm), and only when the ship is en route outside special areas.\n\nEvery pumping, incineration or shore delivery of oil residues must be recorded immediately in the Oil Record Book; failure to do so exposes the Chief Engineer and the Master to severe international prosecution.`,
          },
        ],
      },
      {
        title: 'Piping systems, automation, pumps and electrical safety on board',
        desc: 'Hydraulic circuits, starting-air compressors, main switchboards and lockout/tagout (LOTO).',
        objectives: ['Identify and trace ballast, fire and bilge systems', 'Isolate electrical equipment using the lockout/tagout (LOTO) procedure', 'Maintain engine starting-air pressure'],
        topics: [
          {
            title: 'Isolation procedures and high-voltage electrical safety on board',
            points: ['Five-step LOTO: isolate, lock, test for dead, earth, mark', 'Arc-flash hazards and use of 1000 V / HV insulating equipment', 'Running generators in parallel and load sharing'],
            text: `At sea, the higher conductivity caused by salty, humid air greatly increases the risk of fatal electrical accidents. Before working on an auxiliary or a pump, the engineer must strictly apply the LOTO procedure: lock the breaker with a personal padlock, attach a named warning tag and test for dead with an instrument checked before and after the test.`,
          },
        ],
      },
    ];
  } else if (isHseAuditing) {
    basePool = [
      {
        title: 'Standards and governance of maritime safety (ISM Code / ISO / HSE)',
        desc: 'Structure of the Safety Management System (SMS), company policy and statutory responsibilities.',
        objectives: ['Interpret the requirements of the ISM Code and ISO 45001 / 14001', 'Distinguish the responsibilities of the Designated Person Ashore (DPA) and the Master', 'Identify major non-conformities and observations during audits'],
        topics: [
          {
            title: 'The Safety Management System (SMS) and the role of the DPA',
            points: ['Guaranteed direct link between company senior management and the ship', 'Control of routine operating and critical maintenance procedures', 'Issue and maintenance of the Document of Compliance (DOC) and Safety Management Certificate (SMC)'],
            text: `The International Safety Management Code (ISM Code) requires every shipping company to establish, document and maintain a Safety Management System (SMS). The Designated Person Ashore (DPA) has direct access to the highest level of management to secure the resources needed for safety on board.\n\nAny failure that directly endangers people or the environment is a major non-conformity and can lead to the suspension of the ship’s certificates.`,
          },
        ],
      },
      {
        title: 'Internal audit methods and investigation techniques on board',
        desc: 'Audit planning, crew interviews, evidence sampling and document traceability.',
        objectives: ['Build a thorough audit plan suited to the ship’s operations', 'Conduct respectful, rigorous interviews with all ranks', 'Gather objective evidence without disrupting safe operations'],
        topics: [
          {
            title: 'Conducting the internal audit: gathering objective evidence',
            points: ['Opening meeting with the Master and heads of department', 'Triangulating evidence: direct observation, document review, interviews', 'Impartial non-conformity reports based on measurable criteria'],
            text: `The maritime internal auditor’s role is not to punish but to assess whether the SMS complies and works in practice at sea. Triangulating evidence (comparing the written procedure, what is observed on deck or in the engine room, and the operator’s spontaneous answer) separates a one-off slip from a systemic failure of training or work organisation.`,
          },
        ],
      },
      {
        title: 'Risk management, accident analysis and corrective actions (CAPA)',
        desc: 'Proactive risk assessment (HAZID/HAZOP), root-cause analysis (cause tree) and follow-up of corrective actions.',
        objectives: ['Analyse a marine incident using the 5 Whys and a cause tree', 'Write lasting corrective and preventive actions (CAPA)', 'Assess the effectiveness of measures after implementation'],
        topics: [
          {
            title: 'Accident analysis and corrective action plans (CAPA)',
            points: ['Looking beyond individual error to the underlying organisational factors', 'SMART actions: Specific, Measurable, Achievable, Realistic, Time-bound', 'Formal close-out of non-conformities once evidence is validated'],
            text: `The just culture promoted by the modern maritime industry recognises that human error almost always stems from latent system failures (excessive fatigue, unsuitable tools, ambiguous procedures, commercial pressure). The corrective action plan (CAPA) agreed at the closing meeting formally commits the company to eliminating the root cause, not just the visible symptoms.`,
          },
        ],
      },
    ];
  } else {
    // Tronc commun maritime général pour les autres formations
    basePool = [
      {
        title: `Regulatory and operational foundations: ${course.name}`,
        desc: `International framework, responsibilities on board and regulatory compliance for ${course.name}.`,
        objectives: ['Understand the applicable regulations', 'Identify the roles and obligations of the crew', 'Apply recognised good maritime practice'],
        topics: [
          {
            title: 'Regulatory requirements and maritime obligations',
            points: ['Applicable conventions and IMO recommendations', 'Crew responsibilities and chain of command', 'Mandatory documentation and record keeping on board'],
            text: `The certified course “${course.name}” is delivered within the strict framework of international maritime regulations issued by the International Maritime Organization (IMO) and the relevant Maritime Authority. Safe navigation, the protection of life at sea and the preservation of the marine environment require every officer and seafarer to master the technical protocols and compliance criteria that apply to their duties.`,
          },
        ],
      },
      {
        title: 'Practical application, risk analysis and operating procedures',
        desc: 'Step-by-step procedures, operational checklists and proactive management of hazards at sea.',
        objectives: ['Apply safety checklists before every operation', 'Analyse the critical risks specific to the activity', 'Respond effectively to technical failures'],
        topics: [
          {
            title: 'Standard procedures and control of critical operations',
            points: ['Pre-start checklists and integrity checks', 'Closed-loop communication', 'Accident prevention measures and personal protective equipment'],
            text: `In a hostile marine environment, methodically working through standard checklists is the first line of defence against human error. Operational communication on the bridge and in the engine room must use a closed loop (repeating the order word for word before carrying it out) to remove any ambiguity in the chain of command.`,
          },
        ],
      },
      {
        title: 'Emergency management, lessons learned and continuous improvement',
        desc: 'Crisis protocols, communication with rescue services and a summary of the certified competences.',
        objectives: ['Carry out coordinated emergency manoeuvres', 'Debrief a safety drill', 'Demonstrate all the competences required for the certificate'],
        topics: [
          {
            title: 'Damage control and maintaining collective safety',
            points: ['Raising the alarm and liaising with rescue coordination centres (MRCC)', 'Coordinating the response team and saving lives', 'Final assessment of the competences acquired'],
            text: `The course “${course.name}” culminates in the trainee demonstrating the ability to act calmly, methodically and precisely under operational pressure. Coordination with the maritime rescue coordination centre (MRCC) and command of life-saving manoeuvres ensure the lasting safety of the ship and its crew.`,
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
    const suffix = cycle > 0 ? ` (Advanced part ${cycle + 1})` : '';

    result.push({
      title: `${template.title}${suffix}`,
      desc: template.desc,
      objectives: template.objectives,
      topics: template.topics.map((t, idx) => ({
        title: `${t.title}${cycle > 0 ? ` – Level ${cycle + 1}.${idx + 1}` : ''}`,
        points: t.points,
        text: t.text,
      })),
    });
  }

  return result;
}

/**
 * Génère l'intégralité du contenu pédagogique structuré d'un cours,
 * calibré sur sa durée exacte (jours et heures).
 */
export function generateCoursePedagogicalContent(
  course: Course,
  actorEmail: string
): CoursePedagogicalContent {
  const totalHours = calculateCalibratedHours(course);

  // Nombre de modules proportionnel à la durée :
  // ≤ 4h -> 2 ; 8h -> 3 ; 16h -> 4 ; 24h -> 5 ; 32-40h -> 5 à 8 ; > 40h -> 8 à 12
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
      title: `Chapter ${modNumber}.${cIdx + 1}: ${t.title}`,
      duration_minutes: minutesPerChapter,
      content: t.text,
      key_takeaways: t.points,
    }));

    return {
      id: crypto.randomUUID(),
      module_number: modNumber,
      title: `Module ${modNumber}: ${bp.title}`,
      description: bp.desc,
      duration_hours: hoursPerModule,
      objectives: bp.objectives,
      chapters,
      summary: `On completing module ${modNumber}, the trainee has the competences required for “${bp.title}” and can apply these protocols at sea.`,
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
    target_audience: `Officers, ratings, seagoing and specialist personnel subject to certification requirements for “${course.name}”.`,
    prerequisites: [
      'Medical fitness for service at sea, certified by an approved seafarers’ medical practitioner.',
      'Basic maritime certificates or the prior qualification required for this level of duty.',
      'Command of the working language on board and Standard Marine Communication Phrases (SMCP).',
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
 * Régénère un module individuel.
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
    title: `Module ${moduleNumber}: ${bp.title}`,
    description: bp.desc,
    duration_hours: durationHours,
    objectives: bp.objectives.map((o) => `${o} (in-depth review)`),
    chapters: bp.topics.map((t, cIdx) => ({
      id: crypto.randomUUID(),
      title: `Chapter ${moduleNumber}.${cIdx + 1}: ${t.title}`,
      duration_minutes: minutesPerChapter,
      content: `${t.text}\n\n[Updated with an operational case study]: Lessons learned from recent marine incidents show that these operational principles must be applied with absolute rigour.`,
      key_takeaways: t.points,
    })),
    summary: `Updated summary of Module ${moduleNumber}: command of safety protocols and maritime performance standards.`,
  };
}

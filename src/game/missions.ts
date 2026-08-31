import { MissionDef } from '../types/game';

export const MISSIONS: MissionDef[] = [
  {
    id: 'mission_1',
    title: 'Planicie Roja: Defensa de Núcleos Ancestrales',
    subtitle: 'El Despertar de la Alianza en Tierra Marciana',
    type: 'defense',
    difficulty: 1,
    rewardCredits: 500,
    rewardCores: 3,
    description: 'En las llanuras rojizas de Aethelgard, los invasores atacan los núcleos de energía. Elige qué núcleo defender uno a uno hasta asegurar todos y abrir el portal de extracción central.',
    briefing: 'Comandante, la atmósfera rojiza está saturada de tropas biónicas. Deberás seleccionar y defender cada núcleo de las oleadas. Una vez protegidos todos los núcleos, se activará el Portal Dimensional en el centro del mapa.',
    objectives: [
      'Selecciona y defiende con éxito los núcleos de energía',
      'Neutraliza todas las oleadas de asalto biónico',
      'Llega al Portal Dimensional Central para evacuar'
    ],
    worldSize: { width: 2800, height: 2400 },
    theme: 'mars_red_plains',
    unlocked: true,
    completed: false
  },
  {
    id: 'mission_2',
    title: 'Cañones Marcianos: Sabotaje de Generadores',
    subtitle: 'Incursión en Líneas Enemigas de Arena Roja',
    type: 'sabotage',
    difficulty: 2,
    rewardCredits: 850,
    rewardCores: 5,
    description: 'La maquinaria enemiga drena la energía del cañón mediante 3 grandes generadores biocibernéticos protegidos entre colinas y montañas de roca anaranjada.',
    briefing: 'Los generadores enemigos están blindados con escudos cinéticos. Atraviesa el vasto terreno marciano, elimina los puestos de mando y destruye los 3 generadores.',
    objectives: [
      'Destruye los 3 Generadores Biomecánicos en el mapa',
      'Elimina a las torretas de defensa perimetral',
      'Extrae con todo el escuadrón a salvo'
    ],
    worldSize: { width: 3000, height: 2600 },
    theme: 'mars_red_plains',
    unlocked: false,
    completed: false
  },
  {
    id: 'mission_3',
    title: 'Valle de Óxido: Escolta del Titán',
    subtitle: 'Travesía por los Riscos Rocosos',
    type: 'escort',
    difficulty: 3,
    rewardCredits: 1200,
    rewardCores: 7,
    description: 'Un colosal transporte biológico ancestral fuertemente blindado traslada una reliquia vital a través de una inmensa garganta de arena rojiza. El Titán emite pulsos de sanación que restauran y reviven a tu escuadrón.',
    briefing: 'El titán avanza por el cañón marciano con un blindaje masivo. Cada 7 segundos canaliza energía ancestral para curar a tu escuadrón. Protégelo de los francotiradores y tanques enemigos.',
    objectives: [
      'Escolta al Titán Ancestral (marcado en verde) hasta la extracción',
      'Aprovecha sus pulsos de sanación periódica para mantener a tu escuadrón vivo',
      'Neutraliza los francotiradores y tanques de asalto enemigos'
    ],
    worldSize: { width: 3400, height: 2200 },
    theme: 'mars_red_plains',
    unlocked: false,
    completed: false
  },
  {
    id: 'mission_4',
    title: 'Cráter Central: El Ciber-Behemoth',
    subtitle: 'Asedio al Gran Coloso en el Cráter Rojo',
    type: 'boss_hunt',
    difficulty: 4,
    rewardCredits: 2000,
    rewardCores: 12,
    description: 'El comandante supremo de la invasión, el coloso mecánico "Ciber-Behemoth MK-X", ha aterrizado en el cráter principal del planeta rojo.',
    briefing: '¡Alerta máxima! El Ciber-Behemoth cuenta con escudos refractarios y un arsenal demoledor. Maniobra en el amplio campo de batalla para sobrecargar sus escudos con sinergias.',
    objectives: [
      'Destruye los 4 drones de escudo del Behemoth',
      'Derrota al Ciber-Behemoth MK-X',
      'Sobrevive a las ráfagas sísmicas'
    ],
    worldSize: { width: 3000, height: 3000 },
    theme: 'mars_red_plains',
    unlocked: false,
    completed: false
  },
  {
    id: 'mission_survival',
    title: 'Protocolo Égida: Supervivencia Infinita (2:30)',
    subtitle: 'La Última Línea de Resistencia Marciana',
    type: 'survival',
    difficulty: 5,
    rewardCredits: 1800,
    rewardCores: 10,
    description: 'Enfréntate a las oleadas biocibernéticas en un colosal campo de batalla marciano. ¡Resiste con vida durante 2 minutos y 30 segundos (2:30) hasta que el contador llegue a 0 para ganar la misión y extraer!',
    briefing: 'Un asalto incesante se aproxima sobre la arena roja. La nave de extracción dimensional llegará exactamente en 2:30 minutos. Defiende tu posición y resiste con tu escuadrón hasta que el contador llegue a 0.',
    objectives: [
      'Sobrevive 2:30 minutos ante las oleadas continuas',
      'Mantén con vida a tu líder y aprovecha las sinergias',
      '¡Al llegar el contador a 0:00 ganas la misión y extraes!'
    ],
    worldSize: { width: 2800, height: 2800 },
    theme: 'mars_red_plains',
    unlocked: false,
    completed: false
  }
];

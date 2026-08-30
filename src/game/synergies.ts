import { SynergyComboEvent } from '../types/game';

export interface SynergyComboResult {
  triggered: boolean;
  name: string;
  description: string;
  bonusDamageMultiplier: number;
  effectType: 'refract' | 'ignite' | 'electrolysis' | 'overcharge';
  color: string;
}

export function checkSynergyInteraction(
  projectileType: string,
  targetState: {
    isRooted?: boolean;
    isCoveredInSap?: boolean;
    isInCrystalProximity?: boolean;
    isMarkedByDrone?: boolean;
    isElectrified?: boolean;
  }
): SynergyComboResult | null {
  // 1. Refracción Prismática: Disparo humano a través de cristal/escudo
  if (projectileType === 'plasma' || projectileType === 'bullet') {
    if (targetState.isInCrystalProximity) {
      return {
        triggered: true,
        name: '¡REFRACCIÓN PRISMÁTICA!',
        description: 'El disparo se dividió y amplificó al cruzar el cristal nativo',
        bonusDamageMultiplier: 2.2,
        effectType: 'refract',
        color: '#5ce1e6'
      };
    }
  }

  // 2. Ignición de Savia / Esporas: Plasma / Fuego sobre enemigos enraizados
  if ((projectileType === 'plasma' || projectileType === 'laser') && targetState.isRooted) {
    return {
      triggered: true,
      name: '¡IGNICIÓN DE SAVIA!',
      description: 'El plasma tecnológico prendió fuego a las raíces orgánicas',
      bonusDamageMultiplier: 2.5,
      effectType: 'ignite',
      color: '#ff6b6b'
    };
  }

  // 3. Bio-Electrólisis: Daño balístico / láser sobre enemigos empapados en Savia
  if (targetState.isCoveredInSap) {
    return {
      triggered: true,
      name: '¡BIO-ELECTRÓLISIS!',
      description: 'La savia mística condujo la energía electrocutando en cadena',
      bonusDamageMultiplier: 2.0,
      effectType: 'electrolysis',
      color: '#48dbfb'
    };
  }

  // 4. Piratería Crítica: Enemigo marcado por Dron y enraizado
  if (targetState.isMarkedByDrone && targetState.isRooted) {
    return {
      triggered: true,
      name: '¡PIRATERÍA BIOCIBERNÉTICA!',
      description: 'Los implantes del enemigo se sobrecargaron al quedar atrapado',
      bonusDamageMultiplier: 3.0,
      effectType: 'overcharge',
      color: '#e056fd'
    };
  }

  return null;
}

import { RESOURCE_IDS, resourceOf, type RejectionReason, type ResourceId } from '@/rules/combat';

const MESSAGES: Record<Exclude<RejectionReason, `notEnough:${ResourceId}`>, string> = {
  unknownAbility: 'Unknown ability',
  casterDead: 'You are dead',
  alreadyCasting: 'Already casting',
  onGlobalCooldown: 'Not ready yet',
  onCooldown: 'Still on cooldown',
  invalidTarget: 'Select a target',
  noHealingOverTime: 'No healing over time to use',
  nobodyHurt: 'Nobody is hurt',
  nobodyHealthier: 'Nobody is healthier than them',
  nothingToBalance: 'Everyone is already even',
  nothingToDispel: 'Nothing to dispel',
};

export function rejectionText(reason: RejectionReason): string {
  const id = RESOURCE_IDS.find((entry) => reason === `notEnough:${entry}`);
  return id
    ? `Not enough ${resourceOf(id).name.toLowerCase()}`
    : MESSAGES[reason as keyof typeof MESSAGES];
}

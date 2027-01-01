import { costsOf, type Cost } from '../../../rules/combat';

/** Such as "60 mana", with each resource paid from. */
export const costText = (cost: Cost) =>
  costsOf(cost)
    .map(([resource, amount]) => `${amount} ${resource}`)
    .join(', ') || 'No cost';

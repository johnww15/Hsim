import { resourceOf, type ResourceId } from '../../../rules/combat';
import type { Unit } from '../../../rules/units';
import { Bar } from '../../shared/bars/Bar';

/** A bar for each resource the healer has. */
export function ResourceBars({ healer }: { healer: Unit }) {
  return Object.keys(healer.resources).map((id) => {
    const { name, meter } = resourceOf(id as ResourceId);
    return (
      meter && (
        <Bar
          key={id}
          label={name}
          kind={id as ResourceId}
          {...meter(healer)}
        />
      )
    );
  });
}

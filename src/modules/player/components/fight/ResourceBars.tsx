import { resourceOf, type ResourceId } from '../../../combat';
import type { Unit } from '../../../entities';
import { Bar } from './Bar';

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

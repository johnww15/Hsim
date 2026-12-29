import { RESOURCE_IDS, resourceOf, type RejectionReason, type ResourceId } from '../../../combat';
import type { Unit } from '../../../entities';
import type { FightSnapshot } from '../../controller/fightController';
import { Bar } from './Bar';

const MESSAGE_MS = 1500;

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
};

function messageFor(reason: RejectionReason): string {
  const id = RESOURCE_IDS.find((entry) => reason === `notEnough:${entry}`);
  return id
    ? `Not enough ${resourceOf(id).name.toLowerCase()}`
    : MESSAGES[reason as keyof typeof MESSAGES];
}

interface CastBarProps {
  snapshot: FightSnapshot;
  healer: Unit;
  abilityName: (abilityId: string) => string;
}

export function CastBar({ snapshot, healer, abilityName }: CastBarProps) {
  const { rejection, now, status } = snapshot;
  // A cast still in progress when the fight ends never lands, so it is not shown.
  const casting = status === 'running' || status === 'paused' ? healer.casting : null;
  const message =
    rejection && now - rejection.time < MESSAGE_MS ? messageFor(rejection.reason) : '';

  return (
    <div className="cast-area">
      <p
        className="cast-message"
        role="status"
      >
        {message}
      </p>
      {casting && (
        <Bar
          label="Cast"
          kind="cast"
          // A channel drains, a cast fills.
          value={casting.channelled ? casting.endsAt - now : now - casting.startedAt}
          max={casting.endsAt - casting.startedAt}
          text={`${abilityName(casting.abilityId)} ${((casting.endsAt - now) / 1000).toFixed(1)}s`}
        />
      )}
    </div>
  );
}

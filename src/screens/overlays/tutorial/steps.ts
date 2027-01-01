import type { TabName } from '@/screens/pregame/setup/tabs';

export interface TourStep {
  title: string;
  /**
   * Short points on why the thing matters to the player, not a description of
   * what is on screen. No semicolons, colons or dashes. Nothing about how one
   * class plays.
   */
  points: string[];
  /** A selector for what the step points at. Without one it sits in the middle. */
  target?: string;
  /** The setup panel before a fight, or the screen of a fight under way. */
  screen: 'setup' | 'fight';
  /** The part of the setup panel to open. */
  tab?: TabName;
}

interface TourFacts {
  moveKeys: string;
  hasGrid: boolean;
  /** Left out for a fight with no enrage. */
  enrageMs: number | undefined;
}

const at = (name: string) => `[data-tour="${name}"]`;

/** How the menus and a fight work, whichever class is played. */
export function tourSteps({ moveKeys, hasGrid, enrageMs }: TourFacts): TourStep[] {
  const setup = (title: string, tab: TabName, target: string, points: string[]): TourStep => ({
    title,
    points,
    tab,
    target,
    screen: 'setup',
  });
  const fight = (title: string, target: string, points: string[]): TourStep => ({
    title,
    points,
    target,
    screen: 'fight',
  });

  const grid = fight('Stay out of harm', at('grid'), [
    `Move with ${moveKeys.replaceAll(', ', ' ')}`,
    'Stand in blue pools before they land',
    'Get out of red pools',
    'Moving cancels a spell you are casting',
  ]);

  const enrage = enrageMs
    ? [`Bosses enrage at ${enrageMs / 1000}s into the fight`, 'Beat the boss before it enrages']
    : [];

  return [
    {
      title: 'Welcome',
      points: [
        'Your group fights the boss automatically',
        'Your job is to keep them alive till the boss dies',
        'You lose if you or the tank dies',
      ],
      screen: 'setup',
      tab: 'class',
    },
    setup('Choose your healer', 'class', at('class-dots'), [
      'Each healer plays in a different way',
      'Pick one that suits your playstyle',
    ]),
    setup('Know your enemy', 'boss', at('attacks'), [
      'Uncheck attacks to practise the others',
      'Learn the icons to read a fight timeline',
    ]),
    setup('Your keys', 'keys', at('tab-keys'), ['Move each action to a key you can reach']),
    setup('Grid size', 'options', at('grid-size'), [
      'The grid adds dodging to the gameplay',
      'Turn it off to focus on healing alone',
    ]),
    setup('Game speed', 'options', at('game-speed'), ['Slow the game down while you learn']),
    setup('Your healing toolkit', 'class', at('action-bar'), [
      'Each key casts one ability',
      'Hover over one to learn what it does',
    ]),
    setup('Customise the bar', 'class', at('action-bar'), [
      'Click a slot to choose its ability',
      'Put urgent heals on easy keys',
      'Pick Empty to clear a slot',
      'Each healer keeps its own bar',
    ]),
    fight('The boss', at('boss'), [
      'Be wary of the boss attacks',
      'A boss cast bar warns that a hit is close',
      'It stays up while a lasting attack goes on',
      'The clock shows how long you have lasted',
      ...enrage,
    ]),
    fight('Your group', at('group'), [
      'Watch who is losing health',
      'Click someone and press a key to heal them',
      'Or hover over the target and press a key',
    ]),
    fight('Reading a frame', at('group'), [
      'Green outlined boxes are helping them',
      'Red outlined boxes are harming them',
      'A striped health bar means a shield',
      'A tinted frame has effects you can dispel',
    ]),
    ...(hasGrid ? [grid] : []),
    fight('See it coming', at('timeline'), [
      'Attacks fall towards the Now line',
      'Prepare before they arrive',
    ]),
    fight('Your resource', at('resources'), [
      'Healing comes at a price shown here',
      'Spend it wisely or it costs you the fight',
    ]),
    fight('Timing your casts', at('action-bar'), [
      'Grey means the Global Cooldown is active',
      'Glowing icons are off the Global Cooldown',
    ]),
    setup('Ready', 'class', at('controls'), [
      'Press Start when you are set',
      'Keep your group alive!',
    ]),
  ];
}

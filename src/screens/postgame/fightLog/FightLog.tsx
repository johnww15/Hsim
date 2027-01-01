import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  DialogTrigger,
  Tab,
  TabList,
} from '@fluentui/react-components';
import { useState } from 'react';
import type { FightReport } from '@/screens/controller/fightController';
import { useMoreBelow } from './useMoreBelow';
import { CombatLog } from './CombatLog';
import { FightStatistics } from './FightStatistics';

interface FightLogProps {
  report: () => FightReport;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** What happened in a finished fight. */
export function FightLog({ report, open, onOpenChange }: FightLogProps) {
  const [tab, setTab] = useState<'statistics' | 'log'>('statistics');
  const { ref, moreBelow } = useMoreBelow();

  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => onOpenChange(data.open)}
    >
      <DialogSurface className="fight-log">
        <DialogBody>
          <DialogTitle>Fight log</DialogTitle>
          <DialogContent
            ref={ref}
            className="fight-log-content"
          >
            <TabList
              selectedValue={tab}
              onTabSelect={(_, data) => setTab(data.value === 'log' ? 'log' : 'statistics')}
            >
              <Tab value="statistics">Statistics</Tab>
              <Tab value="log">Combat log</Tab>
            </TabList>
            {/* Only worked out while open. */}
            {open &&
              (tab === 'log' ? (
                <CombatLog report={report()} />
              ) : (
                <FightStatistics report={report()} />
              ))}
          </DialogContent>
          <DialogActions fluid>
            {/* Stands in for the scrollbar, which would cover the numbers. */}
            <span
              className="more-below"
              aria-hidden="true"
            >
              {moreBelow && 'More below ↓'}
            </span>
            <DialogTrigger disableButtonEnhancement>
              <Button appearance="primary">Done</Button>
            </DialogTrigger>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

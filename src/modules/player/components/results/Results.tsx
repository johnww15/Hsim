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
import type { FightReport } from '../../controller/fightController';
import { FightLog } from './FightLog';
import { FightStatistics } from './FightStatistics';

interface ResultsProps {
  report: () => FightReport;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** What happened in a finished fight. */
export function Results({ report, open, onOpenChange }: ResultsProps) {
  const [tab, setTab] = useState<'statistics' | 'log'>('statistics');

  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => onOpenChange(data.open)}
    >
      <DialogTrigger disableButtonEnhancement>
        <Button appearance="subtle">Results</Button>
      </DialogTrigger>
      <DialogSurface className="results">
        <DialogBody>
          <DialogTitle>Results</DialogTitle>
          <DialogContent>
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
                <FightLog report={report()} />
              ) : (
                <FightStatistics report={report()} />
              ))}
          </DialogContent>
          <DialogActions>
            <DialogTrigger disableButtonEnhancement>
              <Button appearance="primary">Done</Button>
            </DialogTrigger>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

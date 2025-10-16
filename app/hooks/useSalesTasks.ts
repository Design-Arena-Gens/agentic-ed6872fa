'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { PRIORITIES, SALES_STAGES, SalesTask, SalesStage, Priority } from '../lib/stages';

const STORAGE_KEY = 'sales-task-app:data';

export interface SalesTaskInput {
  title: string;
  client: string;
  stage: SalesStage;
  owner: string;
  value: number;
  priority: Priority;
  dueDate: string;
  notes?: string;
  lastContact: string;
}

const seedTasks: SalesTask[] = [
  {
    id: 'LT-001',
    title: 'Intro call with Visionary Labs',
    client: 'Visionary Labs',
    stage: 'Prospecting',
    owner: 'Avery Johnson',
    value: 18000,
    priority: 'High',
    dueDate: new Date().toISOString().slice(0, 10),
    notes: 'They need a collaborative workspace for their SDR pod.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6).toISOString(),
    lastContact: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString()
  },
  {
    id: 'LT-002',
    title: 'Proposal review for BrightPath',
    client: 'BrightPath Learning',
    stage: 'Proposal',
    owner: 'Jordan Blake',
    value: 42000,
    priority: 'Medium',
    dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString().slice(0, 10),
    notes: 'Need to highlight ROI for consolidating legacy CRM tooling.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 11).toISOString(),
    lastContact: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString()
  },
  {
    id: 'LT-003',
    title: 'Security review with Apex Industrial',
    client: 'Apex Industrial',
    stage: 'Negotiation',
    owner: 'Casey Flynn',
    value: 76000,
    priority: 'High',
    dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 1).toISOString().slice(0, 10),
    notes: 'Procurement flagged SOC2 report updates.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 21).toISOString(),
    lastContact: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4).toISOString()
  },
  {
    id: 'LT-004',
    title: 'Expansion sync with Northwind',
    client: 'Northwind Group',
    stage: 'Closed Won',
    owner: 'Jamie Rivera',
    value: 125000,
    priority: 'Low',
    dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString().slice(0, 10),
    notes: 'Coordinate onboarding and schedule QBR.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 35).toISOString(),
    lastContact: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString()
  }
];

const defaultOwners = ['Avery Johnson', 'Jordan Blake', 'Casey Flynn', 'Jamie Rivera'];

export function useSalesTasks() {
  const [tasks, setTasks] = useState<SalesTask[]>(seedTasks);
  const [owners, setOwners] = useState<string[]>(defaultOwners);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const payload = JSON.parse(saved) as { tasks: SalesTask[]; owners: string[] };
        if (payload.tasks?.length) {
          setTasks(payload.tasks);
        }
        if (payload.owners?.length) {
          setOwners(payload.owners);
        }
      }
    } catch (error) {
      console.error('Failed to load saved tasks', error);
    } finally {
      setInitialized(true);
    }
  }, []);

  useEffect(() => {
    if (!initialized || typeof window === 'undefined') {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ tasks, owners }));
    } catch (error) {
      console.error('Failed to persist tasks', error);
    }
  }, [tasks, owners, initialized]);

  const addOwner = useCallback((ownerName: string) => {
    setOwners((current) => {
      if (current.includes(ownerName)) {
        return current;
      }
      return [...current, ownerName];
    });
  }, []);

  const addTask = useCallback((input: SalesTaskInput) => {
    const id = `LT-${String(Math.floor(Math.random() * 900) + 100)}`;
    setTasks((current) => [
      {
        id,
        createdAt: new Date().toISOString(),
        ...input
      },
      ...current
    ]);
    addOwner(input.owner);
  }, [addOwner]);

  const updateStage = useCallback((id: string, stage: SalesStage) => {
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, stage, lastContact: new Date().toISOString() } : task))
    );
  }, []);

  const deleteTask = useCallback((id: string) => {
    setTasks((current) => current.filter((task) => task.id !== id));
  }, []);

  const analytics = useMemo(() => {
    const pipelineByStage = SALES_STAGES.map((stage) => {
      const matching = tasks.filter((task) => task.stage === stage);
      const totalValue = matching.reduce((sum, task) => sum + task.value, 0);
      return { stage, count: matching.length, totalValue };
    });

    const totalPipeline = pipelineByStage
      .filter((entry) => entry.stage !== 'Closed Lost')
      .reduce((sum, entry) => sum + entry.totalValue, 0);

    const winRateData = (() => {
      const won = tasks.filter((task) => task.stage === 'Closed Won').length;
      const lost = tasks.filter((task) => task.stage === 'Closed Lost').length;
      const total = won + lost;
      const winRate = total === 0 ? 0 : Math.round((won / total) * 100);
      return { won, lost, total, winRate };
    })();

    const upcoming = tasks
      .slice()
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 5);

    return {
      pipelineByStage,
      totalPipeline,
      winRateData,
      upcoming
    };
  }, [tasks]);

  const filterBy = useCallback(
    (filters: { stage?: SalesStage | 'All'; owner?: string | 'All'; priority?: Priority | 'All' }) => {
      return tasks.filter((task) => {
        const stageOk = filters.stage && filters.stage !== 'All' ? task.stage === filters.stage : true;
        const ownerOk = filters.owner && filters.owner !== 'All' ? task.owner === filters.owner : true;
        const priorityOk =
          filters.priority && filters.priority !== 'All' ? task.priority === filters.priority : true;
        return stageOk && ownerOk && priorityOk;
      });
    },
    [tasks]
  );

  return {
    initialized,
    tasks,
    owners,
    addTask,
    updateStage,
    deleteTask,
    addOwner,
    analytics,
    filterBy,
    stageOptions: ['All', ...SALES_STAGES] as const,
    priorityOptions: ['All', ...PRIORITIES] as const
  };
}

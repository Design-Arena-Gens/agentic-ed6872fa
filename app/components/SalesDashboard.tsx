'use client';

import { useMemo, useState } from 'react';
import { DEFAULT_PLAYBOOKS, PRIORITIES, SALES_STAGES, SalesStage, Priority } from '../lib/stages';
import { useSalesTasks } from '../hooks/useSalesTasks';
import { formatCurrency, formatDate, relativeStatus } from '../lib/format';

const stageColorClasses: Record<SalesStage, string> = {
  Prospecting: 'linear-gradient(135deg, rgba(56,189,248,0.25), rgba(14,165,233,0.35))',
  Qualified: 'linear-gradient(135deg, rgba(74,222,128,0.25), rgba(34,197,94,0.35))',
  Proposal: 'linear-gradient(135deg, rgba(165,180,252,0.25), rgba(99,102,241,0.35))',
  Negotiation: 'linear-gradient(135deg, rgba(253,186,116,0.25), rgba(251,146,60,0.35))',
  'Closed Won': 'linear-gradient(135deg, rgba(134,239,172,0.3), rgba(16,185,129,0.4))',
  'Closed Lost': 'linear-gradient(135deg, rgba(248,113,113,0.25), rgba(239,68,68,0.35))'
};

const stageIcon: Record<SalesStage, string> = {
  Prospecting: '🧭',
  Qualified: '✅',
  Proposal: '📝',
  Negotiation: '🤝',
  'Closed Won': '🏁',
  'Closed Lost': '💤'
};

const priorityOrder = { High: 0, Medium: 1, Low: 2 };

type StageFilterValue = 'All' | SalesStage;
type PriorityFilterValue = 'All' | Priority;

export function SalesDashboard() {
  const sales = useSalesTasks();
  const {
    initialized,
    owners,
    addTask,
    updateStage,
    deleteTask,
    analytics,
    filterBy,
    stageOptions,
    priorityOptions
  } = sales;

  const [stageFilter, setStageFilter] = useState<StageFilterValue>('All');
  const [ownerFilter, setOwnerFilter] = useState<string | 'All'>('All');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilterValue>('All');
  const stageFilters = useMemo(() => stageOptions.slice() as StageFilterValue[], [stageOptions]);
  const priorityFilters = useMemo(() => priorityOptions.slice() as PriorityFilterValue[], [priorityOptions]);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredTasks = useMemo(() => {
    const base = filterBy({ stage: stageFilter, owner: ownerFilter, priority: priorityFilter });
    const searched = searchTerm
      ? base.filter((task) => {
          const haystack = `${task.title} ${task.client} ${task.owner}`.toLowerCase();
          return haystack.includes(searchTerm.toLowerCase());
        })
      : base;
    return searched.slice().sort((a, b) => {
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (priorityDiff !== 0) {
        return priorityDiff;
      }
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [filterBy, stageFilter, ownerFilter, priorityFilter, searchTerm]);

  if (!initialized) {
    return (
      <main style={{ padding: '48px', display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <div className="card" style={{ padding: '32px', textAlign: 'center' }}>
          <span style={{ fontSize: '1.5rem' }}>Loading your sales workspace...</span>
        </div>
      </main>
    );
  }

  return (
    <main style={{ padding: '48px', minHeight: '100vh', maxWidth: '1240px', margin: '0 auto' }}>
      <header style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
        <div>
          <h1 className="title">Revenue Command Center</h1>
          <p className="subtitle">
            Orchestrate every sales motion in one place. Track pipeline health, accelerate deals, and never miss a
            follow-up.
          </p>
        </div>
        <div className="card" style={{ width: '260px', display: 'grid', gap: '12px' }}>
          <div style={{ fontSize: '0.9rem', color: 'var(--muted)' }}>Active Pipeline</div>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>{formatCurrency(analytics.totalPipeline)}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)', fontSize: '0.85rem' }}>
            <span>Win Rate</span>
            <strong style={{ color: 'var(--accent)' }}>{analytics.winRateData.winRate}%</strong>
          </div>
        </div>
      </header>

      <section style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', marginBottom: '24px' }}>
        <TaskComposer owners={owners} onCreate={addTask} />
        <PipelineSummary analytics={analytics} />
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', marginBottom: '24px' }}>
        <div className="card" style={{ display: 'grid', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <div>
              <h2 style={{ margin: '0 0 4px 0' }}>Deal Execution Queue</h2>
              <p className="text-muted" style={{ margin: 0 }}>
                Focus mode for your highest-impact sales motions.
              </p>
            </div>
            <input
              type="search"
              placeholder="Search deals or owners"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              style={{ width: '220px' }}
            />
          </div>

          <FiltersBar
            stageFilter={stageFilter}
            onStageChange={(value) => setStageFilter(value)}
            stageOptions={stageFilters}
            ownerFilter={ownerFilter}
            onOwnerChange={(value) => setOwnerFilter(value)}
            owners={owners}
            priorityFilter={priorityFilter}
            onPriorityChange={(value) => setPriorityFilter(value)}
            priorityOptions={priorityFilters}
          />

          <TaskTable
            tasks={filteredTasks}
            onStageChange={updateStage}
            onDelete={deleteTask}
          />
        </div>

        <div style={{ display: 'grid', gap: '24px' }}>
          <UpcomingTimeline upcoming={analytics.upcoming} />
          <SalesPlaybooks />
        </div>
      </section>
    </main>
  );
}

function TaskComposer({
  owners,
  onCreate
}: {
  owners: string[];
  onCreate: ReturnType<typeof useSalesTasks>['addTask'];
}) {
  const now = new Date();
  const defaultDueDate = new Date(now.getTime() + 1000 * 60 * 60 * 24).toISOString().slice(0, 10);
  const [form, setForm] = useState({
    title: '',
    client: '',
    stage: 'Prospecting' as SalesStage,
    owner: owners[0] ?? '',
    value: 5000,
    priority: 'Medium' as (typeof PRIORITIES)[number],
    dueDate: defaultDueDate,
    notes: '',
    lastContact: new Date().toISOString().slice(0, 10)
  });

  const handleChange = <K extends keyof typeof form>(field: K, value: (typeof form)[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const resetForm = () => {
    setForm({
      title: '',
      client: '',
      stage: 'Prospecting',
      owner: owners[0] ?? '',
      value: 5000,
      priority: 'Medium',
      dueDate: new Date(now.getTime() + 1000 * 60 * 60 * 24).toISOString().slice(0, 10),
      notes: '',
      lastContact: new Date().toISOString().slice(0, 10)
    });
  };

  return (
    <div className="card" style={{ display: 'grid', gap: '12px' }}>
      <div>
        <h2 style={{ margin: '0 0 4px 0' }}>Log next sales motion</h2>
        <p className="text-muted" style={{ margin: 0 }}>
          Capture the context, assign the owner, and keep momentum rolling.
        </p>
      </div>
      <form
        style={{ display: 'grid', gap: '12px' }}
        onSubmit={(event) => {
          event.preventDefault();
          if (!form.title.trim() || !form.client.trim() || !form.owner.trim()) {
            return;
          }
          onCreate({
            title: form.title.trim(),
            client: form.client.trim(),
            stage: form.stage,
            owner: form.owner.trim(),
            value: Number(form.value),
            priority: form.priority,
            dueDate: form.dueDate,
            notes: form.notes?.trim() ?? '',
            lastContact: form.lastContact
          });
          resetForm();
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: '12px' }}>
          <div style={{ display: 'grid', gap: '8px' }}>
            <label style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Task description</label>
            <input
              value={form.title}
              onChange={(event) => handleChange('title', event.target.value)}
              placeholder="e.g. Discovery call recap"
              required
            />
          </div>
          <div style={{ display: 'grid', gap: '8px' }}>
            <label style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Account</label>
            <input
              value={form.client}
              onChange={(event) => handleChange('client', event.target.value)}
              placeholder="Client or prospect"
              required
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
          <SelectField
            label="Pipeline stage"
            value={form.stage}
            options={SALES_STAGES}
            onChange={(value) => handleChange('stage', value as SalesStage)}
          />
          <div style={{ display: 'grid', gap: '8px' }}>
            <label style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Deal value</label>
            <input
              type="number"
              min={0}
              value={form.value}
              onChange={(event) => handleChange('value', Number(event.target.value))}
            />
          </div>
          <SelectField
            label="Priority"
            value={form.priority}
            options={PRIORITIES}
            onChange={(value) => handleChange('priority', value as (typeof PRIORITIES)[number])}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
          <div style={{ display: 'grid', gap: '8px' }}>
            <label style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Owner</label>
            <input
              list="owner-suggestions"
              value={form.owner}
              onChange={(event) => handleChange('owner', event.target.value)}
              placeholder="Deal owner"
              required
            />
            <datalist id="owner-suggestions">
              {owners.map((owner) => (
                <option value={owner} key={owner} />
              ))}
            </datalist>
          </div>
          <div style={{ display: 'grid', gap: '8px' }}>
            <label style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Next touch</label>
            <input
              type="date"
              value={form.dueDate}
              onChange={(event) => handleChange('dueDate', event.target.value)}
              required
            />
          </div>
          <div style={{ display: 'grid', gap: '8px' }}>
            <label style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Last contact</label>
            <input
              type="date"
              value={form.lastContact}
              onChange={(event) => handleChange('lastContact', event.target.value)}
              required
            />
          </div>
        </div>

        <div style={{ display: 'grid', gap: '8px' }}>
          <label style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Call-outs & context</label>
          <textarea
            rows={3}
            value={form.notes}
            onChange={(event) => handleChange('notes', event.target.value)}
            placeholder="Critical blockers, competitor intel, must-have requirements..."
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
          <button
            type="button"
            onClick={resetForm}
            style={{
              background: 'rgba(148, 163, 184, 0.12)',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              borderRadius: '12px',
              padding: '10px 16px',
              color: 'var(--muted)',
              cursor: 'pointer'
            }}
          >
            Reset
          </button>
          <button
            type="submit"
            style={{
              background: 'linear-gradient(135deg, var(--accent), var(--accent-strong))',
              border: 'none',
              borderRadius: '12px',
              padding: '10px 20px',
              color: '#0f172a',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 12px 30px rgba(34, 211, 238, 0.35)'
            }}
          >
            Capture Task
          </button>
        </div>
      </form>
    </div>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <div style={{ display: 'grid', gap: '8px' }}>
      <label style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>{label}</label>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option value={option} key={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

function PipelineSummary({
  analytics
}: {
  analytics: ReturnType<typeof useSalesTasks>['analytics'];
}) {
  return (
    <div className="card" style={{ display: 'grid', gap: '16px' }}>
      <div>
        <h2 style={{ margin: '0 0 4px 0' }}>Pipeline strength</h2>
        <p className="text-muted" style={{ margin: 0 }}>
          Velocity across every stage with instant value exposure.
        </p>
      </div>
      <div style={{ display: 'grid', gap: '12px' }}>
        {analytics.pipelineByStage.map((entry) => (
          <div
            key={entry.stage}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: stageColorClasses[entry.stage],
              borderRadius: '14px',
              padding: '12px 14px',
              border: '1px solid rgba(255,255,255,0.08)',
              backdropFilter: 'blur(8px)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '1.4rem' }}>{stageIcon[entry.stage]}</span>
              <div>
                <div style={{ fontWeight: 600 }}>{entry.stage}</div>
                <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                  {entry.count} open {entry.count === 1 ? 'motion' : 'motions'}
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 700 }}>{formatCurrency(entry.totalValue)}</div>
              <div
                className="pill"
                style={{
                  fontSize: '0.7rem',
                  marginTop: '4px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span style={{ fontSize: '0.8rem' }}>⚡</span>
                Velocity index {(entry.count === 0 ? 0 : Math.min(100, entry.totalValue / 1000)).toFixed(0)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FiltersBar({
  stageFilter,
  onStageChange,
  stageOptions,
  ownerFilter,
  onOwnerChange,
  owners,
  priorityFilter,
  onPriorityChange,
  priorityOptions
}: {
  stageFilter: StageFilterValue;
  onStageChange: (value: StageFilterValue) => void;
  stageOptions: StageFilterValue[];
  ownerFilter: string | 'All';
  onOwnerChange: (value: string | 'All') => void;
  owners: string[];
  priorityFilter: PriorityFilterValue;
  onPriorityChange: (value: PriorityFilterValue) => void;
  priorityOptions: PriorityFilterValue[];
}) {
  return (
    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
      <select value={stageFilter} onChange={(event) => onStageChange(event.target.value as StageFilterValue)}>
        {stageOptions.map((option) => (
          <option key={option} value={option}>
            {option === 'All' ? 'All stages' : option}
          </option>
        ))}
      </select>
      <select value={ownerFilter} onChange={(event) => onOwnerChange(event.target.value as string | 'All')}>
        <option value="All">All owners</option>
        {owners.map((owner) => (
          <option key={owner} value={owner}>
            {owner}
          </option>
        ))}
      </select>
      <select
        value={priorityFilter}
        onChange={(event) => onPriorityChange(event.target.value as PriorityFilterValue)}
      >
        {priorityOptions.map((option) => (
          <option key={option} value={option}>
            {option === 'All' ? 'All priorities' : option}
          </option>
        ))}
      </select>
    </div>
  );
}

function TaskTable({
  tasks,
  onStageChange,
  onDelete
}: {
  tasks: ReturnType<typeof useSalesTasks>['tasks'];
  onStageChange: ReturnType<typeof useSalesTasks>['updateStage'];
  onDelete: ReturnType<typeof useSalesTasks>['deleteTask'];
}) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table>
        <thead>
          <tr>
            <th style={{ minWidth: '140px' }}>Task</th>
            <th>Account</th>
            <th>Owner</th>
            <th>Stage</th>
            <th>Priority</th>
            <th>Value</th>
            <th>Next touch</th>
            <th>Last contact</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {tasks.length === 0 && (
            <tr>
              <td colSpan={9} style={{ textAlign: 'center', padding: '28px 14px', color: 'var(--muted)' }}>
                No sales tasks match your filters yet.
              </td>
            </tr>
          )}
          {tasks.map((task) => {
            const status = relativeStatus(task.dueDate);
            const badgeClass =
              status === 'overdue' ? 'badge-status-overdue' : status === 'today' ? 'badge-status-today' : 'badge-status-upcoming';
            return (
              <tr key={task.id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{task.title}</div>
                  <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                    {task.notes || '—'}
                  </div>
                </td>
                <td>{task.client}</td>
                <td>{task.owner}</td>
                <td>
                  <select
                    value={task.stage}
                    onChange={(event) => onStageChange(task.id, event.target.value as SalesStage)}
                    style={{ minWidth: '140px' }}
                  >
                    {SALES_STAGES.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <span className={`badge badge-priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
                </td>
                <td>{formatCurrency(task.value)}</td>
                <td>
                  <div>{formatDate(task.dueDate)}</div>
                  <span className={`badge ${badgeClass}`}>{status === 'today' ? 'Due today' : status}</span>
                </td>
                <td>{formatDate(task.lastContact)}</td>
                <td>
                  <button
                    onClick={() => onDelete(task.id)}
                    style={{
                      border: 'none',
                      padding: '8px 12px',
                      borderRadius: '10px',
                      background: 'rgba(239,68,68,0.18)',
                      color: 'var(--danger)',
                      cursor: 'pointer'
                    }}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function UpcomingTimeline({
  upcoming
}: {
  upcoming: ReturnType<typeof useSalesTasks>['analytics']['upcoming'];
}) {
  return (
    <div className="card" style={{ display: 'grid', gap: '14px' }}>
      <div>
        <h2 style={{ margin: '0 0 4px 0' }}>Momentum Timeline</h2>
        <p className="text-muted" style={{ margin: 0 }}>
          Immediate focus view for the next five actions.
        </p>
      </div>
      <div style={{ display: 'grid', gap: '12px' }}>
        {upcoming.map((task) => {
          const status = relativeStatus(task.dueDate);
          const badgeClass =
            status === 'overdue' ? 'badge-status-overdue' : status === 'today' ? 'badge-status-today' : 'badge-status-upcoming';
          return (
            <div
              key={task.id}
              style={{
                border: '1px solid rgba(148,163,184,0.2)',
                borderRadius: '14px',
                padding: '12px 14px',
                display: 'grid',
                gap: '6px',
                background: 'rgba(15,23,42,0.55)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span className={`badge badge-stage`} style={{ fontSize: '0.7rem' }}>
                    {task.stage}
                  </span>
                  <strong>{task.title}</strong>
                </div>
                <span className={`badge ${badgeClass}`} style={{ textTransform: 'capitalize' }}>
                  {status === 'today' ? 'Due today' : status}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--muted)' }}>
                <span>{task.client}</span>
                <span>{formatDate(task.dueDate)}</span>
              </div>
            </div>
          );
        })}
        {upcoming.length === 0 && (
          <div
            style={{
              border: '1px dashed rgba(148,163,184,0.35)',
              borderRadius: '14px',
              padding: '16px',
              textAlign: 'center',
              color: 'var(--muted)'
            }}
          >
            Add tasks to populate your momentum timeline.
          </div>
        )}
      </div>
    </div>
  );
}

function SalesPlaybooks() {
  return (
    <div className="card" style={{ display: 'grid', gap: '14px' }}>
      <div>
        <h2 style={{ margin: '0 0 4px 0' }}>Stage playbooks</h2>
        <p className="text-muted" style={{ margin: 0 }}>
          Precision checklists for every motion—share with your team on stand-up.
        </p>
      </div>
      <div style={{ display: 'grid', gap: '12px', maxHeight: '380px', overflowY: 'auto', paddingRight: '6px' }}>
        {DEFAULT_PLAYBOOKS.map((playbook) => (
          <div
            key={playbook.stage}
            style={{
              borderRadius: '14px',
              border: '1px solid rgba(255,255,255,0.08)',
              padding: '14px',
              background: stageColorClasses[playbook.stage]
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '1.4rem' }}>{stageIcon[playbook.stage]}</span>
                <div>
                  <strong>{playbook.stage}</strong>
                  <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                    {playbook.objective}
                  </div>
                </div>
              </div>
              <span className="pill" style={{ fontSize: '0.75rem' }}>
                {playbook.checklist.length} Steps
              </span>
            </div>
            <ul style={{ margin: '12px 0 0 16px', padding: 0, color: '#e2e8f0', fontSize: '0.85rem' }}>
              {playbook.checklist.map((item) => (
                <li key={item} style={{ marginBottom: '4px' }}>
                  {item}
                </li>
              ))}
            </ul>
            <div className="text-muted" style={{ fontSize: '0.75rem', marginTop: '8px' }}>
              Resources: {playbook.resources.join(' · ')}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

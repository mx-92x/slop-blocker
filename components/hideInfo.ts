import type { RuleHit } from '@/components/scorer/Scorer';

export interface HideInfo {
  summary: string;
  total: number | null;
  threshold: number | null;
  hits: RuleHit[];
}

export function renderBreakdown(info: HideInfo): HTMLDetailsElement | null {
  if (info.hits.length === 0) return null;

  const details = document.createElement('details');
  details.className = 'tsf-breakdown';

  const summary = document.createElement('summary');
  summary.textContent = 'Why?';
  summary.className = 'tsf-breakdown-summary';
  details.appendChild(summary);

  if (info.total !== null && info.threshold !== null) {
    const header = document.createElement('div');
    header.className = 'tsf-breakdown-header';
    header.textContent = `Total ${info.total.toFixed(2)} ≥ threshold ${info.threshold.toFixed(2)}`;
    details.appendChild(header);
  }

  const list = document.createElement('ul');
  list.className = 'tsf-breakdown-list';

  for (const hit of info.hits) {
    const li = document.createElement('li');
    li.className = 'tsf-breakdown-item';

    const label = document.createElement('span');
    label.className = 'tsf-breakdown-label';
    label.textContent = `${hit.name}: ${hit.reason}`;

    const score = document.createElement('span');
    score.className = 'tsf-breakdown-score';
    score.textContent = `+${hit.score.toFixed(2)}`;

    li.append(label, score);
    list.appendChild(li);
  }

  details.appendChild(list);
  return details;
}

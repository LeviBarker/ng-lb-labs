import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
  MatCard,
  MatCardActions,
  MatCardContent,
  MatCardHeader,
  MatCardSubtitle,
  MatCardTitle,
} from '@angular/material/card';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BackButtonComponent } from '../../ui/back-button/back-button.component';

export type NodeId =
  | 'need'
  | 'free'
  | 'free-sustainable'
  | 'cheap'
  | 'cheap-sustainable'
  | 'last'
  | 'skip-not-needed'
  | 'get-free'
  | 'get-cheap'
  | 'buy-to-last'
  | 'go-without';

export interface DecisionOption {
  label: string;
  description: string;
  icon: string;
  nextId: NodeId;
  tone: 'primary' | 'secondary';
}

export interface QuestionNode {
  kind: 'question';
  id: NodeId;
  stepNumber: string;
  title: string;
  question: string;
  hint: string;
  icon: string;
  tips: string[];
  options: [DecisionOption, DecisionOption];
}

export interface OutcomeNode {
  kind: 'outcome';
  id: NodeId;
  verdict: string;
  headline: string;
  summary: string;
  icon: string;
  tone: 'positive' | 'caution' | 'neutral';
  nextSteps: string[];
}

export type DecisionNode = QuestionNode | OutcomeNode;

export interface HistoryEntry {
  nodeId: NodeId;
  questionTitle: string;
  answerLabel: string;
}

const DECISION_TREE: Record<NodeId, DecisionNode> = {
  need: {
    kind: 'question',
    id: 'need',
    stepNumber: 'Start',
    title: 'Do you need it?',
    question: 'Do you actually need this right now?',
    hint: 'The cheapest, cleanest product is the one never produced. Before looking anywhere else, check if this solves a real need.',
    icon: 'help_outline',
    tips: [
      'Can you borrow it, rent it, or share it with a neighbor or library?',
      'Can you repair, repurpose, or make do with something you already own?',
      'Wait 48 hours if it feels urgent — does the need still hold up?',
    ],
    options: [
      {
        label: 'Yes, I really need it',
        description: 'Move to checking free options first.',
        icon: 'check_circle',
        nextId: 'free',
        tone: 'primary',
      },
      {
        label: 'No, I can skip it',
        description: 'Hold off for now and avoid unnecessary waste.',
        icon: 'do_not_disturb_on',
        nextId: 'skip-not-needed',
        tone: 'secondary',
      },
    ],
  },
  free: {
    kind: 'question',
    id: 'free',
    stepNumber: 'Step 1',
    title: 'Can you get it free?',
    question: 'Can you acquire this for free?',
    hint: 'Prioritize what already exists in your community or home before spending money or triggering new production.',
    icon: 'volunteer_activism',
    tips: [
      'Buy Nothing groups, Freecycle, or local community boards',
      'Friends, family, tool libraries, or a Library of Things',
      'Salvage, swap meets, or materials you already have on hand',
    ],
    options: [
      {
        label: 'Yes, I can get it free',
        description: 'Check whether the free option is sustainable.',
        icon: 'check_circle',
        nextId: 'free-sustainable',
        tone: 'primary',
      },
      {
        label: 'No, free isn\'t available',
        description: 'Move on to checking cheap options.',
        icon: 'arrow_forward',
        nextId: 'cheap',
        tone: 'secondary',
      },
    ],
  },
  'free-sustainable': {
    kind: 'question',
    id: 'free-sustainable',
    stepNumber: 'Step 1A',
    title: 'Is the free option sustainable?',
    question: 'Is this free option actually sustainable?',
    hint: 'Even free items can carry hidden costs if they pollute, shed toxins, waste energy, or dump a disposal problem on you.',
    icon: 'eco',
    tips: [
      'Is it made of safe, natural, or non-toxic materials?',
      'Is it functional and repairable, or will it quickly become landfill?',
      'Does taking it avoid creating demand for new polluting production?',
    ],
    options: [
      {
        label: 'Yes, it\'s sustainable',
        description: 'Zero cost and low impact — take it!',
        icon: 'verified',
        nextId: 'get-free',
        tone: 'primary',
      },
      {
        label: 'No, it\'s not sustainable',
        description: 'Pass on it and check cheap options instead.',
        icon: 'arrow_forward',
        nextId: 'cheap',
        tone: 'secondary',
      },
    ],
  },
  cheap: {
    kind: 'question',
    id: 'cheap',
    stepNumber: 'Step 2',
    title: 'Can you get it cheap?',
    question: 'Can you get a low-cost option?',
    hint: 'Focus on secondhand goods, natural materials, and hard-core recycled items that keep money in your pocket.',
    icon: 'savings',
    tips: [
      'Thrift stores, estate sales, flea markets, or local classifieds',
      'Refurbished, open-box, or factory-seconds from trusted sources',
      'Simple, natural-material alternatives over complex gadgets',
    ],
    options: [
      {
        label: 'Yes, I can get it cheap',
        description: 'Verify that the cheap option is sustainable.',
        icon: 'check_circle',
        nextId: 'cheap-sustainable',
        tone: 'primary',
      },
      {
        label: 'No, nothing cheap works',
        description: 'Consider buying something built to last.',
        icon: 'arrow_forward',
        nextId: 'last',
        tone: 'secondary',
      },
    ],
  },
  'cheap-sustainable': {
    kind: 'question',
    id: 'cheap-sustainable',
    stepNumber: 'Step 2A',
    title: 'Is the cheap option sustainable?',
    question: 'Is this cheap option sustainable?',
    hint: 'Avoid "false economy" — ultra-cheap polluting products cost more in waste, health, and repeated replacements.',
    icon: 'recycling',
    tips: [
      'Secondhand natural materials (wood, glass, steel, cotton, wool) beat cheap virgin plastic.',
      'Does it eliminate polluting production rather than rewarding disposable manufacturing?',
      'Can it be recycled hard-core, composted, or repaired at end of life?',
    ],
    options: [
      {
        label: 'Yes, it\'s sustainable',
        description: 'Great value without sacrificing life or the planet.',
        icon: 'verified',
        nextId: 'get-cheap',
        tone: 'primary',
      },
      {
        label: 'No, it\'s not sustainable',
        description: 'Skip the cheap version and check built-to-last options.',
        icon: 'arrow_forward',
        nextId: 'last',
        tone: 'secondary',
      },
    ],
  },
  last: {
    kind: 'question',
    id: 'last',
    stepNumber: 'Step 3',
    title: 'Built to last & sustainable?',
    question: 'Can you get one that is built to last AND sustainable?',
    hint: 'If free and cheap sustainable options aren\'t available, only buy new when it will genuinely endure with minimal footprint.',
    icon: 'build',
    tips: [
      'Durable, modular, or backed by a repairable warranty',
      'Made from natural, non-toxic, or high-percentage recycled materials',
      'Produced by makers who minimize pollution across the supply chain',
    ],
    options: [
      {
        label: 'Yes, durable & sustainable',
        description: 'Buy once, maintain it well, and use it for years.',
        icon: 'verified',
        nextId: 'buy-to-last',
        tone: 'primary',
      },
      {
        label: 'No, no good option exists',
        description: 'Consider going without rather than compromising.',
        icon: 'block',
        nextId: 'go-without',
        tone: 'secondary',
      },
    ],
  },
  'skip-not-needed': {
    kind: 'outcome',
    id: 'skip-not-needed',
    verdict: 'Skip It',
    headline: 'Save your money and leave it behind',
    summary:
      'Since you don\'t genuinely need it right now, the best move is zero cost and zero footprint. You can always revisit this tree later if it becomes a real need.',
    icon: 'spa',
    tone: 'neutral',
    nextSteps: [
      'Make a note of it and wait before revisiting.',
      'See if a habit change or existing item solves the urge.',
    ],
  },
  'get-free': {
    kind: 'outcome',
    id: 'get-free',
    verdict: 'Go For It (Free)',
    headline: 'Free and sustainable — the best possible win',
    summary:
      'You met a real need without spending money or fueling polluting production. Take care of it and keep it in circulation when you\'re done.',
    icon: 'celebration',
    tone: 'positive',
    nextSteps: [
      'Maintain or repair it so it lasts as long as possible.',
      'Pass it on or recycle it hard-core when you no longer need it.',
    ],
  },
  'get-cheap': {
    kind: 'outcome',
    id: 'get-cheap',
    verdict: 'Go For It (Cheap)',
    headline: 'Affordable and sustainable — smart choice',
    summary:
      'You found a low-cost option that respects both your budget and your standards. As cheap as you can be without sacrificing life.',
    icon: 'thumb_up',
    tone: 'positive',
    nextSteps: [
      'Double-check condition so you don\'t end up replacing it soon.',
      'Clean, repair, and keep it in use — then pass it on or recycle.',
    ],
  },
  'buy-to-last': {
    kind: 'outcome',
    id: 'buy-to-last',
    verdict: 'Buy to Last',
    headline: 'Invest once in something sustainable',
    summary:
      'You genuinely need it, and free or cheap sustainable options aren\'t available. Investing in a durable, low-impact product beats repeatedly buying disposable junk.',
    icon: 'workspace_premium',
    tone: 'positive',
    nextSteps: [
      'Confirm repairability, warranty, and natural or recycled materials.',
      'Care for it deliberately so its cost-per-year drops toward zero.',
    ],
  },
  'go-without': {
    kind: 'outcome',
    id: 'go-without',
    verdict: 'Consider Going Without',
    headline: 'Don\'t fund polluting or disposable production',
    summary:
      'No free, cheap, or buy-to-last sustainable option exists right now. Going without preserves your standards and gives you time to find a creative alternative.',
    icon: 'shield',
    tone: 'caution',
    nextSteps: [
      'Look for a completely different workflow that doesn\'t require this item.',
      'Keep an eye on secondhand alerts in case a vintage natural version shows up.',
    ],
  },
};

export const TREE_OVERVIEW_STEPS: Array<{
  id: NodeId;
  badge: string;
  label: string;
  yesTarget: string;
  noTarget: string;
}> = [
  {
    id: 'need',
    badge: 'Start',
    label: 'Do you need it?',
    yesTarget: 'Check Free',
    noTarget: 'Skip it',
  },
  {
    id: 'free',
    badge: '1',
    label: 'Can you get it free?',
    yesTarget: 'Check sustainability',
    noTarget: 'Check Cheap',
  },
  {
    id: 'free-sustainable',
    badge: '1A',
    label: 'Is the free option sustainable?',
    yesTarget: 'Go for it!',
    noTarget: 'Check Cheap',
  },
  {
    id: 'cheap',
    badge: '2',
    label: 'Can you get it cheap?',
    yesTarget: 'Check sustainability',
    noTarget: 'Check Built to Last',
  },
  {
    id: 'cheap-sustainable',
    badge: '2A',
    label: 'Is the cheap option sustainable?',
    yesTarget: 'Go for it!',
    noTarget: 'Check Built to Last',
  },
  {
    id: 'last',
    badge: '3',
    label: 'Built to last & sustainable?',
    yesTarget: 'Buy to last',
    noTarget: 'Consider going without',
  },
];

@Component({
  selector: 'app-sustainable-buy',
  standalone: true,
  imports: [
    FormsModule,
    BackButtonComponent,
    MatButton,
    MatCard,
    MatCardActions,
    MatCardContent,
    MatCardHeader,
    MatCardSubtitle,
    MatCardTitle,
    MatFormField,
    MatLabel,
    MatInput,
    MatIcon,
  ],
  templateUrl: './sustainable-buy.component.html',
  styleUrl: './sustainable-buy.component.css',
})
export class SustainableBuyComponent {
  private readonly snackBar = inject(MatSnackBar);

  readonly itemName = signal('');
  readonly currentNodeId = signal<NodeId>('need');
  readonly history = signal<HistoryEntry[]>([]);
  readonly treeExpanded = signal(true);

  readonly overviewSteps = TREE_OVERVIEW_STEPS;

  readonly currentNode = computed<DecisionNode>(() => DECISION_TREE[this.currentNodeId()]);

  readonly visitedIds = computed<Set<NodeId>>(() => {
    const ids = new Set<NodeId>(this.history().map((entry) => entry.nodeId));
    ids.add(this.currentNodeId());
    return ids;
  });

  readonly lastNote = computed<string | null>(() => {
    const hist = this.history();
    if (hist.length === 0) {
      return null;
    }
    const prev = hist[hist.length - 1];
    if (prev.nodeId === 'free-sustainable' && this.currentNodeId() === 'cheap') {
      return 'Free option wasn\'t sustainable — checking cheap options next.';
    }
    if (prev.nodeId === 'cheap-sustainable' && this.currentNodeId() === 'last') {
      return 'Cheap option wasn\'t sustainable — checking built-to-last options next.';
    }
    return null;
  });

  choose(option: DecisionOption): void {
    const node = this.currentNode();
    if (node.kind !== 'question') {
      return;
    }

    this.history.update((entries) => [
      ...entries,
      {
        nodeId: node.id,
        questionTitle: node.title,
        answerLabel: option.label,
      },
    ]);
    this.currentNodeId.set(option.nextId);
  }

  goBack(): void {
    const hist = this.history();
    if (hist.length === 0) {
      return;
    }
    const previous = hist[hist.length - 1];
    this.history.set(hist.slice(0, -1));
    this.currentNodeId.set(previous.nodeId);
  }

  jumpTo(index: number): void {
    const hist = this.history();
    const target = hist[index];
    if (!target) {
      return;
    }
    this.history.set(hist.slice(0, index));
    this.currentNodeId.set(target.nodeId);
  }

  restart(): void {
    this.history.set([]);
    this.currentNodeId.set('need');
  }

  toggleTree(): void {
    this.treeExpanded.update((value) => !value);
  }

  async copySummary(): Promise<void> {
    const node = this.currentNode();
    if (node.kind !== 'outcome') {
      return;
    }

    const item = this.itemName().trim();
    const lines = [
      `Sustainable Buying Decision${item ? `: ${item}` : ''}`,
      `Verdict: ${node.verdict} — ${node.headline}`,
      '',
      'Path:',
      ...this.history().map((entry, idx) => `${idx + 1}. ${entry.questionTitle} → ${entry.answerLabel}`),
      '',
      node.summary,
    ];

    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      this.snackBar.open('Clipboard API is not available in this browser.', 'Dismiss', { duration: 3000 });
      return;
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      this.snackBar.open('Decision summary copied to clipboard', 'Dismiss', { duration: 2500 });
    } catch {
      this.snackBar.open('Could not copy summary', 'Dismiss', { duration: 3000 });
    }
  }
}

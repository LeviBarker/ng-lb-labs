export type SunExposure = 'full-sun' | 'partial-shade' | 'full-shade';
export type SoilType = 'loamy' | 'sandy' | 'clay' | 'raised-mix' | 'compost-rich';
export type PlantCategory = 'vegetable' | 'herb' | 'flower' | 'fruit';
export type GrowingSeason = 'spring' | 'summer' | 'fall' | 'winter' | 'all-season';
export type GrowthStage = 'seedling' | 'growing' | 'flowering' | 'harvest-ready';
export type TaskType = 'water' | 'fertilize' | 'prune' | 'harvest' | 'plant' | 'pest-control' | 'other';
export type TaskPriority = 'low' | 'medium' | 'high';
export type JournalEntryType = 'observation' | 'harvest' | 'weather' | 'soil' | 'milestone';

export interface Plant {
  id: string;
  name: string;
  scientificName?: string;
  category: PlantCategory;
  sun: SunExposure;
  waterFrequencyDays: number;
  daysToHarvest: number;
  spacingPerSqFt: number;
  companions: string[];
  avoid: string[];
  color: string;
  icon: string;
  imageUrl?: string;
  season: GrowingSeason;
  notes?: string;
  isCustom?: boolean;
  createdAt?: string;
}

export interface BedCell {
  plantId: string;
  plantedDate: string;
  status: GrowthStage;
  notes?: string;
}

export interface GardenBed {
  id: string;
  name: string;
  description?: string;
  rows: number;
  cols: number;
  sunExposure: SunExposure;
  soilType: SoilType;
  cells: Record<string, BedCell>; // keyed by "row_col"
  createdAt: string;
  updatedAt: string;
}

export interface CareTask {
  id: string;
  title: string;
  type: TaskType;
  dueDate: string; // YYYY-MM-DD
  bedId?: string;
  plantName?: string;
  priority: TaskPriority;
  completed: boolean;
  completedAt?: string | null;
  notes?: string;
  createdAt: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  entryType: JournalEntryType;
  bedId?: string;
  plantName?: string;
  harvestAmount?: string;
  notes: string;
  createdAt: string;
}

export interface UserProfile {
  displayName: string;
  email?: string;
  zone?: string;
  updatedAt: string;
}

export interface GardenExportData {
  version: 1;
  exportedAt: string;
  beds: GardenBed[];
  customPlants: Plant[];
  tasks: CareTask[];
  journal: JournalEntry[];
}

export const SUN_LABELS: Record<SunExposure, string> = {
  'full-sun': 'Full Sun (6+ hrs)',
  'partial-shade': 'Partial Shade (3–6 hrs)',
  'full-shade': 'Full Shade (<3 hrs)',
};

export const SOIL_LABELS: Record<SoilType, string> = {
  'raised-mix': 'Raised Bed Mix',
  loamy: 'Loamy',
  'compost-rich': 'Compost Rich',
  sandy: 'Sandy',
  clay: 'Clay',
};

export const TASK_TYPE_META: Record<TaskType, { label: string; icon: string; color: string }> = {
  water: { label: 'Water', icon: 'water_drop', color: '#2b7a9b' },
  fertilize: { label: 'Fertilize', icon: 'science', color: '#7a6830' },
  prune: { label: 'Prune', icon: 'content_cut', color: '#5c6b57' },
  harvest: { label: 'Harvest', icon: 'agriculture', color: '#c26d4a' },
  plant: { label: 'Plant', icon: 'yard', color: '#2d5a3d' },
  'pest-control': { label: 'Pest Care', icon: 'bug_report', color: '#9e4747' },
  other: { label: 'Other', icon: 'task_alt', color: '#6b665c' },
};

export const JOURNAL_TYPE_META: Record<JournalEntryType, { label: string; icon: string; color: string }> = {
  observation: { label: 'Observation', icon: 'visibility', color: '#2d5a3d' },
  harvest: { label: 'Harvest', icon: 'inventory_2', color: '#c26d4a' },
  weather: { label: 'Weather', icon: 'wb_cloudy', color: '#2b7a9b' },
  soil: { label: 'Soil & Compost', icon: 'layers', color: '#7a5c3a' },
  milestone: { label: 'Milestone', icon: 'auto_awesome', color: '#b07b26' },
};

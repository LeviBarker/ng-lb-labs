import { Injectable, computed, effect, inject, signal } from '@angular/core';
import {
  Firestore,
  Timestamp,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
} from '@angular/fire/firestore';
import { LoginStore } from '../../../slices/login/login.store';
import { BUILT_IN_PLANTS } from '../data/seed-data';
import {
  BedCell,
  CareTask,
  GardenBed,
  GardenExportData,
  JournalEntry,
  Plant,
  UserProfile,
} from '../models/garden.models';

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function sanitizeCells(cells: Record<string, BedCell> | undefined): Record<string, BedCell> {
  const out: Record<string, BedCell> = {};
  if (!cells) return out;
  for (const [key, cell] of Object.entries(cells)) {
    if (!cell || !cell.plantId) continue;
    const clean: BedCell = {
      plantId: String(cell.plantId),
      plantedDate: String(cell.plantedDate ?? new Date().toISOString().slice(0, 10)),
      status: cell.status ?? 'seedling',
    };
    const trimmedNotes = typeof cell.notes === 'string' ? cell.notes.trim().slice(0, 300) : '';
    if (trimmedNotes) {
      clean.notes = trimmedNotes;
    }
    out[key] = clean;
  }
  return out;
}

export interface CompanionAlert {
  neighborName: string;
  relation: 'good' | 'avoid';
}

@Injectable({ providedIn: 'root' })
export class GardenStoreService {
  private readonly firestore = inject(Firestore);
  private readonly loginStore = inject(LoginStore);

  private readonly _beds = signal<GardenBed[]>([]);
  private readonly _customPlants = signal<Plant[]>([]);
  private readonly _tasks = signal<CareTask[]>([]);
  private readonly _journal = signal<JournalEntry[]>([]);
  private readonly _profile = signal<UserProfile>({
    displayName: '',
    zone: '',
    updatedAt: '',
  });
  private readonly _loadingSlices = signal<ReadonlySet<string>>(new Set());

  private unsubscribers: Array<() => void> = [];

  readonly beds = this._beds.asReadonly();
  readonly customPlants = this._customPlants.asReadonly();
  readonly tasks = this._tasks.asReadonly();
  readonly journal = this._journal.asReadonly();
  readonly profile = this._profile.asReadonly();
  readonly syncing = computed(
    () => this.loginStore.isLoading() || this._loadingSlices().size > 0
  );
  readonly currentUser = this.loginStore.user;

  readonly isCloudActive = computed(() => this.loginStore.user() !== null);

  readonly allPlants = computed<Plant[]>(() =>
    this.isCloudActive() ? [...BUILT_IN_PLANTS, ...this._customPlants()] : []
  );

  readonly plantMap = computed<Map<string, Plant>>(() => {
    const map = new Map<string, Plant>();
    for (const p of this.allPlants()) map.set(p.id, p);
    return map;
  });

  readonly stats = computed(() => {
    const beds = this._beds();
    const tasks = this._tasks();
    const today = new Date().toISOString().slice(0, 10);

    let totalSlots = 0;
    let plantedSlots = 0;
    let harvestReady = 0;

    for (const bed of beds) {
      totalSlots += bed.rows * bed.cols;
      const cellList = Object.values(bed.cells ?? {});
      plantedSlots += cellList.length;
      harvestReady += cellList.filter((c) => c.status === 'harvest-ready').length;
    }

    const openTasks = tasks.filter((t) => !t.completed);
    const dueToday = openTasks.filter((t) => t.dueDate <= today).length;

    return {
      totalBeds: beds.length,
      totalSlots,
      plantedSlots,
      occupancyPercent: totalSlots > 0 ? Math.round((plantedSlots / totalSlots) * 100) : 0,
      harvestReady,
      dueToday,
      openTasksCount: openTasks.length,
      journalCount: this._journal().length,
    };
  });

  constructor() {
    effect(() => {
      const user = this.loginStore.user();
      this.cleanupListeners();

      if (user) {
        this.attachCloudListeners(user.uid);
      } else {
        this.clearState();
      }
    });
  }

  getPlantImage(plant: Plant): string {
    return plant.imageUrl?.trim() || '';
  }

  private cleanupListeners(): void {
    for (const unsub of this.unsubscribers) unsub();
    this.unsubscribers = [];
  }

  private clearState(): void {
    this._beds.set([]);
    this._customPlants.set([]);
    this._tasks.set([]);
    this._journal.set([]);
    this._profile.set({ displayName: '', zone: '', updatedAt: '' });
    this._loadingSlices.set(new Set());
  }

  private markSliceLoaded(slice: string): void {
    this._loadingSlices.update((current) => {
      if (!current.has(slice)) return current;
      const next = new Set(current);
      next.delete(slice);
      return next;
    });
  }

  private attachCloudListeners(uid: string): void {
    this._loadingSlices.set(new Set(['beds', 'plants', 'tasks', 'journal', 'profile']));

    const bedsUnsub = onSnapshot(
      collection(this.firestore, 'users', uid, 'beds'),
      (snap) => {
        const beds: GardenBed[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: data['name'],
            description: data['description'] ?? '',
            rows: data['rows'],
            cols: data['cols'],
            sunExposure: data['sunExposure'],
            soilType: data['soilType'],
            cells: data['cells'] ?? {},
            createdAt: toIsoString(data['createdAt']),
            updatedAt: toIsoString(data['updatedAt']),
          };
        });
        this._beds.set(beds);
        this.markSliceLoaded('beds');
      },
      () => this.markSliceLoaded('beds')
    );

    const plantsUnsub = onSnapshot(
      collection(this.firestore, 'users', uid, 'plants'),
      (snap) => {
        const plants: Plant[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: data['name'],
            scientificName: data['scientificName'] ?? '',
            category: data['category'],
            sun: data['sun'],
            waterFrequencyDays: data['waterFrequencyDays'],
            daysToHarvest: data['daysToHarvest'],
            spacingPerSqFt: data['spacingPerSqFt'],
            companions: data['companions'] ?? [],
            avoid: data['avoid'] ?? [],
            color: data['color'] ?? '#3f7a4d',
            icon: data['icon'] ?? 'spa',
            imageUrl: data['imageUrl'] || undefined,
            season: data['season'],
            notes: data['notes'] ?? '',
            isCustom: true,
            createdAt: toIsoString(data['createdAt']),
          };
        });
        this._customPlants.set(plants);
        this.markSliceLoaded('plants');
      },
      () => this.markSliceLoaded('plants')
    );

    const tasksUnsub = onSnapshot(
      collection(this.firestore, 'users', uid, 'tasks'),
      (snap) => {
        const tasks: CareTask[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: data['title'],
              type: data['type'],
              dueDate: data['dueDate'],
              bedId: data['bedId'] || undefined,
              plantName: data['plantName'] || undefined,
              priority: data['priority'],
              completed: Boolean(data['completed']),
              completedAt: data['completedAt'] ? toIsoString(data['completedAt']) : null,
              notes: data['notes'] ?? '',
              createdAt: toIsoString(data['createdAt']),
            };
          })
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
        this._tasks.set(tasks);
        this.markSliceLoaded('tasks');
      },
      () => this.markSliceLoaded('tasks')
    );

    const journalUnsub = onSnapshot(
      collection(this.firestore, 'users', uid, 'journal'),
      (snap) => {
        const entries: JournalEntry[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: data['title'],
              date: data['date'],
              entryType: data['entryType'],
              bedId: data['bedId'] || undefined,
              plantName: data['plantName'] || undefined,
              harvestAmount: data['harvestAmount'] || undefined,
              notes: data['notes'] ?? '',
              createdAt: toIsoString(data['createdAt']),
            };
          })
          .sort((a, b) => b.date.localeCompare(a.date));
        this._journal.set(entries);
        this.markSliceLoaded('journal');
      },
      () => this.markSliceLoaded('journal')
    );

    const profileUnsub = onSnapshot(
      doc(this.firestore, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          this._profile.set({
            displayName: data['displayName'] ?? '',
            email: data['email'] || undefined,
            zone: data['zone'] ?? '',
            updatedAt: toIsoString(data['updatedAt']),
          });
        }
        this.markSliceLoaded('profile');
      },
      () => this.markSliceLoaded('profile')
    );

    this.unsubscribers.push(bedsUnsub, plantsUnsub, tasksUnsub, journalUnsub, profileUnsub);
  }

  getCellCompanionAlerts(bed: GardenBed, row: number, col: number): CompanionAlert[] {
    const cell = bed.cells[`${row}_${col}`];
    if (!cell) return [];
    const plant = this.plantMap().get(cell.plantId);
    if (!plant) return [];

    const alerts: CompanionAlert[] = [];
    const seen = new Set<string>();
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];

    for (const [dr, dc] of dirs) {
      const nCell = bed.cells[`${row + dr}_${col + dc}`];
      if (!nCell) continue;
      const neighbor = this.plantMap().get(nCell.plantId);
      if (!neighbor || neighbor.id === plant.id || seen.has(neighbor.name)) continue;

      const isGood =
        plant.companions.includes(neighbor.name) || neighbor.companions.includes(plant.name);
      const isAvoid =
        plant.avoid.includes(neighbor.name) || neighbor.avoid.includes(plant.name);

      if (isAvoid) {
        alerts.push({ neighborName: neighbor.name, relation: 'avoid' });
        seen.add(neighbor.name);
      } else if (isGood) {
        alerts.push({ neighborName: neighbor.name, relation: 'good' });
        seen.add(neighbor.name);
      }
    }

    return alerts;
  }

  async saveBed(input: Omit<GardenBed, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string): Promise<void> {
    const user = this.loginStore.user();
    if (!user) return;

    const id = existingId ?? generateId('bed');
    const existing = existingId ? this._beds().find((b) => b.id === existingId) : undefined;
    const ref = doc(this.firestore, 'users', user.uid, 'beds', id);
    const payload = {
      name: input.name.trim().slice(0, 80),
      description: (input.description ?? '').trim().slice(0, 300),
      rows: Math.min(12, Math.max(1, Math.round(input.rows))),
      cols: Math.min(12, Math.max(1, Math.round(input.cols))),
      sunExposure: input.sunExposure,
      soilType: input.soilType,
      cells: sanitizeCells(input.cells),
      updatedAt: Timestamp.now(),
    };
    if (existing) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: Timestamp.now() });
    }
  }

  async updateBedCell(bedId: string, key: string, cell: BedCell | null): Promise<void> {
    const bed = this._beds().find((b) => b.id === bedId);
    if (!bed) return;
    const nextCells: Record<string, BedCell> = { ...bed.cells };
    if (cell) nextCells[key] = cell;
    else delete nextCells[key];

    await this.saveBed(
      {
        name: bed.name,
        description: bed.description,
        rows: bed.rows,
        cols: bed.cols,
        sunExposure: bed.sunExposure,
        soilType: bed.soilType,
        cells: nextCells,
      },
      bed.id
    );
  }

  async deleteBed(bedId: string): Promise<void> {
    const user = this.loginStore.user();
    if (!user) return;
    await deleteDoc(doc(this.firestore, 'users', user.uid, 'beds', bedId));
  }

  async addCustomPlant(plant: Omit<Plant, 'id' | 'isCustom' | 'createdAt'>): Promise<void> {
    const user = this.loginStore.user();
    if (!user) return;

    const id = generateId('plant');
    await setDoc(doc(this.firestore, 'users', user.uid, 'plants', id), {
      name: plant.name.trim().slice(0, 80),
      scientificName: (plant.scientificName ?? '').trim().slice(0, 120),
      category: plant.category,
      sun: plant.sun,
      waterFrequencyDays: Math.min(30, Math.max(1, Math.round(plant.waterFrequencyDays))),
      daysToHarvest: Math.min(365, Math.max(1, Math.round(plant.daysToHarvest))),
      spacingPerSqFt: Math.min(36, Math.max(1, Math.round(plant.spacingPerSqFt))),
      companions: plant.companions.slice(0, 30),
      avoid: plant.avoid.slice(0, 30),
      color: plant.color.slice(0, 20),
      icon: plant.icon.slice(0, 40),
      imageUrl: (plant.imageUrl ?? '').trim().slice(0, 500),
      season: plant.season,
      notes: (plant.notes ?? '').trim().slice(0, 500),
      isCustom: true,
      createdAt: Timestamp.now(),
    });
  }

  async deleteCustomPlant(plantId: string): Promise<void> {
    const user = this.loginStore.user();
    if (!user) return;
    await deleteDoc(doc(this.firestore, 'users', user.uid, 'plants', plantId));
  }

  async saveTask(input: Omit<CareTask, 'id' | 'createdAt'>, existingId?: string): Promise<void> {
    const user = this.loginStore.user();
    if (!user) return;

    const id = existingId ?? generateId('task');
    const existing = existingId ? this._tasks().find((t) => t.id === existingId) : undefined;
    const ref = doc(this.firestore, 'users', user.uid, 'tasks', id);
    const payload = {
      title: input.title.trim().slice(0, 120),
      type: input.type,
      dueDate: input.dueDate,
      bedId: (input.bedId ?? '').slice(0, 128),
      plantName: (input.plantName ?? '').slice(0, 80),
      priority: input.priority,
      completed: input.completed,
      completedAt: input.completed ? Timestamp.now() : null,
      notes: (input.notes ?? '').trim().slice(0, 400),
    };
    if (existing) await updateDoc(ref, payload);
    else await setDoc(ref, { ...payload, createdAt: Timestamp.now() });
  }

  async toggleTask(task: CareTask): Promise<void> {
    const completed = !task.completed;
    await this.saveTask(
      {
        title: task.title,
        type: task.type,
        dueDate: task.dueDate,
        bedId: task.bedId,
        plantName: task.plantName,
        priority: task.priority,
        completed,
        completedAt: completed ? new Date().toISOString() : null,
        notes: task.notes,
      },
      task.id
    );
  }

  async deleteTask(taskId: string): Promise<void> {
    const user = this.loginStore.user();
    if (!user) return;
    await deleteDoc(doc(this.firestore, 'users', user.uid, 'tasks', taskId));
  }

  async addJournalEntry(input: Omit<JournalEntry, 'id' | 'createdAt'>): Promise<void> {
    const user = this.loginStore.user();
    if (!user) return;

    const id = generateId('journal');
    await setDoc(doc(this.firestore, 'users', user.uid, 'journal', id), {
      title: input.title.trim().slice(0, 120),
      date: input.date,
      entryType: input.entryType,
      bedId: (input.bedId ?? '').slice(0, 128),
      plantName: (input.plantName ?? '').slice(0, 80),
      harvestAmount: (input.harvestAmount ?? '').slice(0, 80),
      notes: input.notes.trim().slice(0, 1500),
      createdAt: Timestamp.now(),
    });
  }

  async deleteJournalEntry(entryId: string): Promise<void> {
    const user = this.loginStore.user();
    if (!user) return;
    await deleteDoc(doc(this.firestore, 'users', user.uid, 'journal', entryId));
  }

  async updateProfile(profile: Pick<UserProfile, 'displayName' | 'zone'>): Promise<void> {
    const user = this.loginStore.user();
    if (!user) return;

    await setDoc(doc(this.firestore, 'users', user.uid), {
      displayName: profile.displayName.trim().slice(0, 80) || 'Gardener',
      email: user.email ?? '',
      zone: (profile.zone ?? '').trim().slice(0, 20),
      updatedAt: Timestamp.now(),
    });
  }

  exportData(): GardenExportData {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      beds: this._beds(),
      customPlants: this._customPlants(),
      tasks: this._tasks(),
      journal: this._journal(),
    };
  }
}

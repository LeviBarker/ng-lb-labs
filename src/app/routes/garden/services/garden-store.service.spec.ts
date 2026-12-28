import { TestBed } from '@angular/core/testing';
import { Firestore } from '@angular/fire/firestore';
import { patchState } from '@ngrx/signals';
import { LoginStore } from '../../../slices/login/login.store';
import { GardenStoreService } from './garden-store.service';

describe('GardenStoreService', () => {
  let service: GardenStoreService;
  let loginStore: InstanceType<typeof LoginStore>;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('verdant_beds_v1', JSON.stringify([{ id: 'cached', name: 'Cached Bed', rows: 2, cols: 2, sunExposure: 'full-sun', soilType: 'raised-mix', cells: {}, createdAt: '', updatedAt: '' }]));

    TestBed.configureTestingModule({
      providers: [
        GardenStoreService,
        { provide: Firestore, useValue: {} },
      ],
    });

    loginStore = TestBed.inject(LoginStore);
    patchState(loginStore, { user: null, isLoading: true });
    service = TestBed.inject(GardenStoreService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should report syncing while auth state is loading', () => {
    TestBed.flushEffects();
    expect(service.syncing()).toBeTrue();
  });

  it('should not load demo or localStorage data when signed out', () => {
    patchState(loginStore, { user: null, isLoading: false });
    TestBed.flushEffects();

    expect(service.isCloudActive()).toBeFalse();
    expect(service.syncing()).toBeFalse();
    expect(service.beds()).toEqual([]);
    expect(service.customPlants()).toEqual([]);
    expect(service.allPlants()).toEqual([]);
    expect(service.tasks()).toEqual([]);
    expect(service.journal()).toEqual([]);
    expect(service.profile().displayName).toBe('');
    expect(service.profile().zone).toBe('');
  });

  it('should ignore mutations when signed out', async () => {
    patchState(loginStore, { user: null, isLoading: false });
    TestBed.flushEffects();

    await service.saveBed({
      name: 'Blocked Bed',
      description: '',
      rows: 2,
      cols: 2,
      sunExposure: 'full-sun',
      soilType: 'raised-mix',
      cells: {},
    });
    await service.saveTask({
      title: 'Blocked Task',
      type: 'water',
      dueDate: '2026-12-28',
      priority: 'low',
      completed: false,
      notes: '',
    });
    await service.addJournalEntry({
      title: 'Blocked Entry',
      date: '2026-12-28',
      entryType: 'observation',
      notes: '',
    });
    await service.updateProfile({ displayName: 'Should Not Save', zone: '9b' });

    expect(service.beds()).toEqual([]);
    expect(service.tasks()).toEqual([]);
    expect(service.journal()).toEqual([]);
    expect(service.profile().displayName).toBe('');
  });
});

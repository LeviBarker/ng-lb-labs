import {ComponentFixture, TestBed} from '@angular/core/testing';
import {signal} from '@angular/core';
import {of} from 'rxjs';
import {Auth} from '@angular/fire/auth';
import {provideNoopAnimations} from '@angular/platform-browser/animations';
import {HomeschoolListComponent} from './homeschool-list.component';
import {HomeschoolRecordsService} from '../../slices/homeschool-records/homeschool-records.service';
import {HomeschoolStandardsRepository} from '../../slices/homeschool-standards/homeschool-standards.repository';
import {HomeschoolRecord} from '../../models/homeschool-record';

describe('HomeschoolListComponent', () => {
  let component: HomeschoolListComponent;
  let fixture: ComponentFixture<HomeschoolListComponent>;

  const mockRecords: HomeschoolRecord[] = [
    {
      id: 'older',
      name: 'Fractions Worksheet',
      date: '2025-01-10T00:00:00.000Z',
      description: 'Practice adding fractions',
      standardsCoding: ['MATH.1']
    },
    {
      id: 'newer',
      name: 'Volcano Diorama',
      date: '2025-02-15T00:00:00.000Z',
      description: 'Baking soda experiment',
      standardsCoding: ['SCI.2']
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeschoolListComponent],
      providers: [
        provideNoopAnimations(),
        {
          provide: HomeschoolRecordsService,
          useValue: {getByUser: () => of(mockRecords)}
        },
        {
          provide: HomeschoolStandardsRepository,
          useValue: {entities: signal([])}
        },
        {
          provide: Auth,
          useValue: {}
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(HomeschoolListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

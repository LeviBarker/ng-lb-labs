import {Component, computed, inject, signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {Router} from '@angular/router';
import {Auth, user} from '@angular/fire/auth';
import {toSignal} from '@angular/core/rxjs-interop';
import {catchError, map, of, switchMap, tap} from 'rxjs';
import {MatButton, MatIconButton} from '@angular/material/button';
import {MatCard, MatCardContent, MatCardHeader, MatCardSubtitle, MatCardTitle} from '@angular/material/card';
import {MatChip, MatChipSet} from '@angular/material/chips';
import {MatFormField, MatLabel, MatPrefix, MatSuffix} from '@angular/material/form-field';
import {MatIcon} from '@angular/material/icon';
import {MatInput} from '@angular/material/input';
import {MatProgressBar} from '@angular/material/progress-bar';
import {MatTooltip} from '@angular/material/tooltip';
import {HomeschoolRecord} from '../../models/homeschool-record';
import {HomeschoolRecordsService} from '../../slices/homeschool-records/homeschool-records.service';
import {HomeschoolStandardsRepository} from '../../slices/homeschool-standards/homeschool-standards.repository';
import {FirebaseImageComponent} from '../../ui/firebase-image/firebase-image.component';
import {BackButtonComponent} from '../../ui/back-button/back-button.component';

@Component({
  selector: 'app-homeschool-list',
  imports: [
    BackButtonComponent,
    DatePipe,
    FirebaseImageComponent,
    MatButton,
    MatCard,
    MatCardContent,
    MatCardHeader,
    MatCardSubtitle,
    MatCardTitle,
    MatChip,
    MatChipSet,
    MatFormField,
    MatIcon,
    MatIconButton,
    MatInput,
    MatLabel,
    MatPrefix,
    MatProgressBar,
    MatSuffix,
    MatTooltip
  ],
  templateUrl: './homeschool-list.component.html',
  standalone: true,
  styleUrl: './homeschool-list.component.css'
})
export class HomeschoolListComponent {
  private readonly recordsService = inject(HomeschoolRecordsService);
  private readonly standardsRepository = inject(HomeschoolStandardsRepository);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  isLoading = signal(true);
  loadError = signal<string | null>(null);
  searchQuery = signal('');

  records = toSignal(
    user(this.auth).pipe(
      switchMap((currentUser) => {
        if (!currentUser?.uid) {
          this.isLoading.set(false);
          this.loadError.set(null);
          return of([] as HomeschoolRecord[]);
        }

        this.isLoading.set(true);
        this.loadError.set(null);

        return this.recordsService.getByUser(currentUser.uid).pipe(
          map((items) => this.sortNewestFirst(items)),
          tap(() => this.isLoading.set(false)),
          catchError(() => {
            this.isLoading.set(false);
            this.loadError.set('Unable to load assignments right now. Please try again.');
            return of([] as HomeschoolRecord[]);
          })
        );
      })
    ),
    {initialValue: [] as HomeschoolRecord[]}
  );

  private readonly standardDescriptions = computed(() => {
    const mapByCode = new Map<string, string>();
    for (const standard of this.standardsRepository.entities() ?? []) {
      mapByCode.set(standard.coding, standard.description);
    }
    return mapByCode;
  });

  filteredRecords = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const allRecords = this.records();
    if (!query) {
      return allRecords;
    }

    return allRecords.filter((record) => {
      const name = (record.name ?? '').toLowerCase();
      const description = (record.description ?? '').toLowerCase();
      const matchesStandards = (record.standardsCoding ?? []).some((code) =>
        code.toLowerCase().includes(query)
      );
      return name.includes(query) || description.includes(query) || matchesStandards;
    });
  });

  subtitle = computed(() => {
    if (this.isLoading()) {
      return 'Loading assignments…';
    }
    const total = this.records().length;
    const shown = this.filteredRecords().length;
    if (total === 0) {
      return 'No assignments uploaded yet';
    }
    const label = total === 1 ? 'assignment' : 'assignments';
    if (this.searchQuery().trim()) {
      return `Showing ${shown} of ${total} ${label}`;
    }
    return `${total} ${label}`;
  });

  hasStandards(record: HomeschoolRecord): boolean {
    return Array.isArray(record.standardsCoding) && record.standardsCoding.length > 0;
  }

  standardTooltip(code: string): string {
    return this.standardDescriptions().get(code) ?? code;
  }

  onSearchInput(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
  }

  clearSearch() {
    this.searchQuery.set('');
  }

  async goHome() {
    await this.router.navigate(['/']);
  }

  async goToAdd() {
    await this.router.navigate(['homeschool/add']);
  }

  trackByRecord(index: number, record: HomeschoolRecord): string {
    return record.id ?? `${record.date}-${record.name ?? index}`;
  }

  private sortNewestFirst(records: HomeschoolRecord[]): HomeschoolRecord[] {
    return [...records].sort((a, b) => {
      const timeA = Date.parse(a.date ?? '') || 0;
      const timeB = Date.parse(b.date ?? '') || 0;
      return timeB - timeA;
    });
  }
}

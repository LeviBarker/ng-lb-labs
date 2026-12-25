import { Routes } from '@angular/router';
import { GardenShellComponent } from './garden-shell.component';
import { GardenDashboardComponent } from './pages/dashboard/dashboard.component';
import { GardenBedsComponent } from './pages/beds/beds.component';
import { GardenPlantsComponent } from './pages/plants/plants.component';
import { GardenTasksComponent } from './pages/tasks/tasks.component';
import { GardenJournalComponent } from './pages/journal/journal.component';
import { GardenSettingsComponent } from './pages/settings/settings.component';

export const GARDEN_ROUTES: Routes = [
  {
    path: '',
    component: GardenShellComponent,
    children: [
      { path: '', component: GardenDashboardComponent, title: 'Garden Planner — LB Labs' },
      { path: 'beds', component: GardenBedsComponent, title: 'Garden Beds — LB Labs' },
      { path: 'plants', component: GardenPlantsComponent, title: 'Plant Catalog — LB Labs' },
      { path: 'tasks', component: GardenTasksComponent, title: 'Care Tasks — LB Labs' },
      { path: 'journal', component: GardenJournalComponent, title: 'Garden Journal — LB Labs' },
      { path: 'settings', component: GardenSettingsComponent, title: 'Garden Settings — LB Labs' },
    ],
  },
];

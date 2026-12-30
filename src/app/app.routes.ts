import {Routes} from '@angular/router';
import {HomeComponent} from './routes/home/home.component';
import {NotFoundComponent} from './routes/not-found/not-found.component';
import {authGuard} from './routes/auth.guard';
import {HomeschoolComponent} from './routes/homeschool/homeschool.component';
import {SubjectDetailComponent} from './routes/subject-detail/subject-detail.component';
import {PersonalDashboardComponent} from './routes/personal-dashboard/personal-dashboard.component';
import {HomeschoolListComponent} from './routes/homeschool-list/homeschool-list.component';
import {GARDEN_ROUTES} from './routes/garden/garden.routes';
import {DeveloperToolsComponent} from './routes/developer-tools/developer-tools.component';
import {SustainableBuyComponent} from './routes/sustainable-buy/sustainable-buy.component';
import {WoodBurningComponent} from './routes/wood-burning/wood-burning.component';

export const routes: Routes = [
  {
    path: 'homeschool',
    component: HomeschoolListComponent,
    canActivate: [authGuard],
  },
  {
    path: 'homeschool/add',
    component: HomeschoolComponent,
    canActivate: [authGuard],
  },
  {
    path: 'homeschool/subject/:id',
    component: SubjectDetailComponent,
    canActivate: [authGuard],
  },
  {
    path: 'garden',
    children: GARDEN_ROUTES,
    canActivate: [authGuard],
  },
  {
    path: 'personal-dashboard',
    component: PersonalDashboardComponent,
  },
  {
    path: 'developer-tools',
    component: DeveloperToolsComponent,
  },
  {
    path: 'browser-info',
    redirectTo: 'developer-tools',
    pathMatch: 'full',
  },
  {
    path: 'sustainable-buy',
    component: SustainableBuyComponent,
  },
  {
    path: 'wood-burning',
    component: WoodBurningComponent,
  },
  {
    path: '',
    component: HomeComponent,
    pathMatch: 'full'
  },
  {
    path: '**',
    component: NotFoundComponent
  }
];

export interface VisibleRoute {
  title: string;
  path: string;
  protected?: boolean;
}

export const visibleRoutes: VisibleRoute[] = [
  {
    title: 'Homeschool App',
    path: './homeschool',
    protected: true
  },
  {
    title: 'Garden Planner',
    path: './garden',
    protected: true
  },
  {
    title: 'Developer Tools',
    path: './developer-tools'
  },
  {
    title: 'Sustainable Buying Lab',
    path: './sustainable-buy'
  },
  {
    title: 'Wood Burning Lab',
    path: './wood-burning'
  },
  {
    title: '404 Page',
    path: './fake-page'
  }
]

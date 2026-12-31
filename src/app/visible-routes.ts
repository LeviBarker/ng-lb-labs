export interface VisibleRoute {
  title: string;
  path: string;
  icon: string;
  iconClass: string;
  protected?: boolean;
}

export const visibleRoutes: VisibleRoute[] = [
  {
    title: 'Homeschool App',
    path: './homeschool',
    icon: 'school',
    iconClass: 'icon-school',
    protected: true
  },
  {
    title: 'Garden Planner',
    path: './garden',
    icon: 'local_florist',
    iconClass: 'icon-garden',
    protected: true
  },
  {
    title: 'Developer Tools',
    path: './developer-tools',
    icon: 'build',
    iconClass: 'icon-devtools'
  },
  {
    title: 'Sustainable Buying Lab',
    path: './sustainable-buy',
    icon: 'eco',
    iconClass: 'icon-eco'
  },
  {
    title: 'Wood Burning Lab',
    path: './wood-burning',
    icon: 'local_fire_department',
    iconClass: 'icon-fire'
  },
  {
    title: '404 Page',
    path: './fake-page',
    icon: 'error_outline',
    iconClass: 'icon-error'
  }
];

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
    title: 'Sustainable Buying',
    path: './sustainable-buy',
    icon: 'eco',
    iconClass: 'icon-eco'
  },
  {
    title: 'Wood Burning',
    path: './wood-burning',
    icon: 'local_fire_department',
    iconClass: 'icon-fire'
  },
  {
    title: 'Notes',
    path: './notes',
    icon: 'sticky_note_2',
    iconClass: 'icon-notes'
  },
  {
    title: '404 Page',
    path: './fake-page',
    icon: 'error_outline',
    iconClass: 'icon-error'
  }
];

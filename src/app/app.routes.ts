import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'projects',
    loadComponent: () => import('remote/Component').then((m) => m.App),
  },
  { path: '', pathMatch: 'full', redirectTo: 'projects' },
];

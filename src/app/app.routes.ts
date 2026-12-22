import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Projects } from './pages/projects/projects';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: Home },
  {
    path: 'projects',
    component: Projects,
    children: [
      {
        path: '',
        loadComponent: () => import('remote/Component').then((m) => m.App),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];

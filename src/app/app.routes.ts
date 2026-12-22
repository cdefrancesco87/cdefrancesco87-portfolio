import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Projects } from './pages/projects/projects';
import { RemoteUnavailable } from './pages/projects/remote-unavailable/remote-unavailable';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: Home },
  {
    path: 'projects',
    component: Projects,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('remote/Component').then(
            (m) => m.App,
            (error: unknown) => {
              console.error('Unable to load the projects remote:', error);
              return RemoteUnavailable;
            },
          ),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];

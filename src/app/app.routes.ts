import { provideHttpClient, withXhr } from '@angular/common/http';
import { Routes } from '@angular/router';
import FileUpload from './file-upload/file-upload';

export const routes: Routes = [
  {
    path: '',
    component: FileUpload,
    title: 'File upload',
  },
  {
    path: 'real-upload',
    loadComponent: () => import('./real-upload/real-upload'),
    title: 'Real upload',
    // XHR backend: the default fetch backend can't report upload progress.
    providers: [provideHttpClient(withXhr())],
  },
];

import { Routes } from '@angular/router';
import { VehiclesComponent } from './vehicles/vehicles.component';

export const routes: Routes = [
    {
    path: 'vehicles',
    component: VehiclesComponent, 
    title: 'Vehicle Records Manager'
  },
  {
    path: '', 
    redirectTo: 'vehicles', 
    pathMatch: 'full'
  }
];

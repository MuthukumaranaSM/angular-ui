// import { Injectable } from '@angular/core';
// import { HttpClient } from '@angular/common/http';
// import { Vehicle, UpdateVehiclePayload } from '../types/vehicle.types';

// @Injectable({
//   providedIn: 'root'
// })
// export class VehicleService {
//   private apiUrl = 'http://localhost:3000'; // adjust if your backend uses a different port

//   constructor(private http: HttpClient) {}

//   getVehicles() {
//     return this.http.get<Vehicle[]>(`${this.apiUrl}/vehicles`);
//   }

//   updateVehicle(payload: UpdateVehiclePayload) {
//     return this.http.put<Vehicle>(`${this.apiUrl}/vehicles/${payload.id}`, payload);
//   }

//   deleteVehicle(id: number) {
//     return this.http.delete(`${this.apiUrl}/vehicles/${id}`);
//   }
// }
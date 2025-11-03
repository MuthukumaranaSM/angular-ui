import { Component, EventEmitter, Input, Output, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VehicleService } from '../vehicles/vehicles.component';
import { Vehicle, UpdateVehiclePayload } from '../vehicles/vehicles.component';
import { RouterLink, RouterLinkActive } from '@angular/router';

// Form model for the editable fields only
interface EditFormState {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  car_make: string;
  car_model: string;
}

@Component({
  selector: 'app-edit-vehicle',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive],
  template: `
    <!-- Modal Overlay -->
    <div class="modal d-block" tabindex="-1" style="background-color: rgba(0,0,0,0.5);">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <form #editForm="ngForm" (ngSubmit)="saveChanges()">
            <div class="modal-header bg-warning text-dark">
              <h5 class="modal-title">Edit Vehicle: {{ originalData.vin }}</h5>
              <button type="button" class="btn-close" (click)="closeModal.emit()"></button>
            </div>

            <div class="modal-body">
              <div *ngIf="message()" [class]="status() === 'error' ? 'text-danger' : 'text-success'" class="mb-3">
                {{ message() }}
              </div>

              <div class="row">
                <!-- Read-only fields -->
                <div class="col-md-6 mb-3">
                  <label class="form-label">VIN (Read Only)</label>
                  <input type="text" class="form-control" [ngModel]="originalData.vin" name="vin" disabled>
                </div>
                <div class="col-md-6 mb-3">
                  <label class="form-label">Age (Years)</label>
                  <input type="text" class="form-control" [ngModel]="originalData.age_of_vehicle" name="age" disabled>
                </div>
              </div>

              <!-- Editable Fields with ngModel binding -->
              <div class="row">
                <div class="col-md-6 mb-3">
                  <label class="form-label">First Name</label>
                  <input type="text" class="form-control" [(ngModel)]="formState.first_name" name="first_name" required>
                </div>
                <div class="col-md-6 mb-3">
                  <label class="form-label">Last Name</label>
                  <input type="text" class="form-control" [(ngModel)]="formState.last_name" name="last_name" required>
                </div>
              </div>

              <div class="row">
                <div class="col-md-6 mb-3">
                  <label class="form-label">Car Make</label>
                  <input type="text" class="form-control" [(ngModel)]="formState.car_make" name="car_make" required>
                </div>
                <div class="col-md-6 mb-3">
                  <label class="form-label">Car Model</label>
                  <input type="text" class="form-control" [(ngModel)]="formState.car_model" name="car_model" required>
                </div>
              </div>

              <div class="mb-3">
                <label class="form-label">Email</label>
                <input type="email" class="form-control" [(ngModel)]="formState.email" name="email" required>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="closeModal.emit()" [disabled]="isLoading()">Cancel</button>
              <button type="submit" class="btn btn-warning" [disabled]="!editForm.valid || isLoading()">
                @if (isLoading()) {
                  <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                  Saving...
                } @else {
                  Save Changes
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class EditVehicleComponent implements OnInit {
  // Inputs/Outputs
  @Input({ required: true }) originalData!: Vehicle;
  @Output() closeModal = new EventEmitter<void>();
  @Output() recordUpdated = new EventEmitter<void>();

  // Signals + local form state
  isLoading = signal(false);
  message = signal('');
  status = signal<'success' | 'error'>('success');
  formState: EditFormState = {
    id: 0,
    first_name: '',
    last_name: '',
    email: '',
    car_make: '',
    car_model: '',
  };

  constructor(private vehicleService: VehicleService) {}

  ngOnInit(): void {
    if (!this.originalData) return;
    // Initialize editable state from input
    this.formState = {
      id: this.originalData.id,
      first_name: this.originalData.first_name,
      last_name: this.originalData.last_name,
      email: this.originalData.email,
      car_make: this.originalData.car_make,
      car_model: this.originalData.car_model,
    };
  }

  async saveChanges() {
    if (this.isLoading()) return;

    this.isLoading.set(true);
    this.message.set('');
    this.status.set('success');

    // Build the backend payload: keep VIN and other readonly fields from originalData
    const payload: UpdateVehiclePayload = {
      id: this.formState.id,
      first_name: this.formState.first_name,
      last_name: this.formState.last_name,
      email: this.formState.email,
      car_make: this.formState.car_make,
      car_model: this.formState.car_model,
       vin: this.originalData.vin,
      manufactured_date: this.originalData.manufactured_date,
    } as UpdateVehiclePayload;

    try {
      await this.vehicleService.updateVehicle(payload);
      this.status.set('success');
      this.message.set('Update successful!');
      this.recordUpdated.emit();
      this.closeModal.emit();
    } catch (error: any) {
      this.status.set('error');
      this.message.set(`Update failed: ${error?.message ?? 'Network Error'}`);
    } finally {
      this.isLoading.set(false);
    }
  }
}

import { Component, EventEmitter, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VehicleService } from '../vehicles/vehicles.component'; 

@Component({
  selector: 'app-batch-import',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Modal Overlay -->
    <div class="modal d-block" tabindex="-1" style="background-color: rgba(0,0,0,0.5);">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header bg-primary text-white">
            <h5 class="modal-title">Import Vehicle Records</h5>
            <button type="button" class="btn-close btn-close-white" (click)="closeModal.emit()"></button>
          </div>
          <div class="modal-body">
            <p>Select a CSV or Excel file to upload. This will run as a background batch job.</p>
            
            <!-- File Input -->
            <input 
              type="file" 
              class="form-control" 
              accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
              (change)="onFileSelected($event)"
            >
            
            <!-- Status and Loading -->
            <div *ngIf="message()" [class]="status() === 'error' ? 'text-danger' : 'text-success'" class="mt-3">
              {{ message() }}
            </div>
            
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" (click)="closeModal.emit()" [disabled]="isLoading()">Close</button>
            <button 
              type="button" 
              class="btn btn-success" 
              (click)="startUpload()" 
              [disabled]="!selectedFile() || isLoading()">
              @if (isLoading()) {
                <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                Uploading...
              } @else {
                Start Import Job
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./batch-import.component.css']
})
export class BatchImportComponent {
  
  @Output() closeModal = new EventEmitter<void>();
  
  // Component State
  selectedFile = signal<File | null>(null);
  isLoading = signal(false);
  message = signal('');
  status = signal<'success' | 'error'>('success');

  // Inject the service for the REST call
  constructor(private vehicleService: VehicleService) {}

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile.set(input.files[0]);
      this.message.set(`File selected: ${input.files[0].name}`);
    }
  }

  async startUpload() {
    const file = this.selectedFile();
    if (!file) return;

    this.isLoading.set(true);
    this.message.set('Sending file to backend...');

    try {
      // CRITICAL: Call the VehicleService method to execute the REST POST upload
      const result = await this.vehicleService.uploadImportFile(file);
      
      this.status.set('success');
      this.message.set(result.message || `Job ID ${result.jobId} submitted successfully.`);

      // Optionally close the modal after successful submission
      setTimeout(() => this.closeModal.emit(), 3000); 

    } catch (error: any) {
      this.status.set('error');
      this.message.set(`Upload failed: ${error.message || 'Server error.'}`);
    } finally {
      this.isLoading.set(false);
    }
  }
}

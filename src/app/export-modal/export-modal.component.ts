import { Component, ChangeDetectionStrategy, signal, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VehicleService } from '../vehicles/vehicles.component'; 

@Component({
  selector: 'app-export-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal d-block" tabindex="-1" role="dialog">
      <div class="modal-dialog modal-dialog-centered" role="document">
        <div class="modal-content shadow-lg border-0 rounded-4">
          <div class="modal-header bg-warning text-white border-0 rounded-top-4">
            <h5 class="modal-title">Export Vehicle Data</h5>
            <button type="button" class="btn-close btn-close-white" (click)="closeModal.emit()" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            
            <!-- INPUT PHASE -->
            @if (status() === 'INPUT') {
              <div class="mb-3">
                <label for="minAge" class="form-label">Minimum Vehicle Age (Years):</label>
                <input 
                  type="number" 
                  id="minAge" 
                  class="form-control" 
                  [(ngModel)]="minAge" 
                  min="1" 
                  placeholder="e.g., 10"
                >
                <div class="form-text">Exports vehicles older than this age.</div>
              </div>
            }

            <!-- STATUS DISPLAY -->
            @switch (status()) {
              @case ('LOADING') {
                <div class="text-center py-4">
                  <div class="spinner-border text-primary" role="status"></div>
                  <p class="mt-3 text-primary">Queuing job (Age > {{ minAge }})...</p>
                </div>
              }
              @case ('QUEUED') {
                <div class="alert alert-info text-center">
                  <p class="h6">Job Queued Successfully!</p>
                  <p class="mb-0">
                    Job ID: <strong>{{ jobId() }}</strong>
                  </p>
                  <p class="mb-0">
                    <small>The file is now being generated. Please wait a moment and click 'Download File' when ready.</small>
                  </p>
                  <button 
                    class="btn btn-success mt-3" 
                    (click)="handleDownload(jobId()!)" 
                    [disabled]="isDownloading() || !jobId()">
                    @if (isDownloading()) {
                      <span class="spinner-border spinner-border-sm me-2"></span>Downloading...
                    } @else {
                      <i class="bi bi-download me-1"></i> Download File Now
                    }
                  </button>
                </div>
              }
              @case ('DOWNLOADING') {
                <div class="text-center py-4 text-success">
                  <p class="h6">Download Initiated...</p>
                  <p>Check your browser downloads.</p>
                </div>
              }
              @case ('ERROR') {
                <div class="alert alert-danger text-center">
                  <p class="h6">Export Failed</p>
                  <p class="mb-0">{{ errorMessage() }}</p>
                </div>
              }
            }
          </div>
          <div class="modal-footer border-0">
            <button type="button" class="btn btn-secondary" (click)="closeModal.emit()">Close</button>
            @if (status() === 'INPUT') {
              <button 
                type="button" 
                class="btn btn-warning" 
                (click)="triggerExportJob()"
                [disabled]="!minAge || minAge < 1">
                Trigger Export
              </button>
            }
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show"></div>
  `,
  styles: [`
    .modal {
      display: block;
      background-color: rgba(0, 0, 0, 0.5);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExportModalComponent {
  private vehicleService = inject(VehicleService);
  
  // Component State
  minAge: number = 10; // Default export age
  status = signal<'INPUT' | 'LOADING' | 'QUEUED' | 'DOWNLOADING' | 'ERROR'>('INPUT');
  jobId = signal<string | null>(null);
  errorMessage = signal<string | null>(null);
  isDownloading = signal(false);

  // Outputs
  @Output() closeModal = new EventEmitter<void>();

  async triggerExportJob() {
    if (!this.minAge || this.minAge < 1) {
      this.errorMessage.set('Please enter a valid minimum age.');
      this.status.set('ERROR');
      return;
    }

    this.status.set('LOADING');
    this.errorMessage.set(null);

    try {
      // Phase 1: Trigger the GraphQL Mutation
      const result = await this.vehicleService.triggerExport(this.minAge);
      this.jobId.set(result.jobId);
      this.status.set('QUEUED');
      
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Export job failed to queue.');
      this.status.set('ERROR');
    }
  }

  async handleDownload(jobId: string) {

    if (!jobId) {
        this.errorMessage.set('Error: Job ID is missing for download.');
        this.status.set('ERROR');
        this.isDownloading.set(false);
        return;
    }
    this.isDownloading.set(true);
    this.errorMessage.set(null);
    
    try {
      // Phase 2: Call the REST download endpoint using the jobId
      await this.vehicleService.downloadFile(jobId);
      
      // If successful, close the modal as the download has been triggered by the browser
      this.closeModal.emit(); 
      
    } catch (error: any) {
      this.isDownloading.set(false);
      // Update status to show the specific download error
      this.errorMessage.set(error.message || 'File download failed.');
      this.status.set('ERROR');
    }
  }
}

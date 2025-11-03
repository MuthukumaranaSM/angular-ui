import { Component, signal } from '@angular/core'; 
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';

import { BatchImportComponent } from './batch-import/batch-import.component';
import { ExportModalComponent } from './export-modal/export-modal.component'; 
import { NotificationToastComponent } from './notification-toast/notification-toast.componenet';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    BatchImportComponent,
    ExportModalComponent,
    NotificationToastComponent
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  title = 'Vehicle Manager';
  isImportModalOpen = signal(false);
  isExportModalOpen = signal(false); 

  openImportModal() {
    this.isImportModalOpen.set(true);
  }

  closeImportModal() {
    this.isImportModalOpen.set(false);
  }

  openExportModal() {
    this.isExportModalOpen.set(true);
  }

  closeExportModal() {
    this.isExportModalOpen.set(false);
  }
  
  triggerExport() {
    this.openExportModal();
  }
}

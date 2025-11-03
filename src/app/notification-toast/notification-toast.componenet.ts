import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService, JobNotification } from '../services/notification.services';
import { Subscription } from 'rxjs';

interface NotificationWithId extends JobNotification {
  id: number;
}

@Component({
  selector: 'app-notification-toast',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="notification-container">
      @for (notification of notifications(); track notification.id) {
        <div 
          class="notification-toast animate-slide-in"
          [class.success]="notification.status === 'SUCCESS'"
          [class.failed]="notification.status === 'FAILED'">
          
          <div class="notification-header">
            <span class="notification-icon">
              @if (notification.status === 'SUCCESS') {
                <i class="bi bi-check-circle-fill"></i>
              } @else {
                <i class="bi bi-x-circle-fill"></i>
              }
            </span>
            <span class="notification-title">
              {{ notification.type }} {{ notification.status }}
            </span>
            <button 
              class="close-btn" 
              (click)="removeNotification(notification.id)"
              aria-label="Close">
              ×
            </button>
          </div>
          
          <div class="notification-body">
            <p class="notification-message">{{ notification.message }}</p>
            @if (notification.status === 'SUCCESS' && notification.type === 'EXPORT' && notification.downloadUrl) {
              <button class="download-link" (click)="handleDownload(notification.downloadUrl!)">
                <i class="bi bi-download me-1"></i> Download File
              </button>
            }
          </div>
          
          <div class="notification-footer">
            <small class="text-muted">
              Job ID: {{ notification.jobId }}
              @if (notification.count > 0) {
                <span> • {{ notification.count }} records</span>
              }
            </small>
          </div>
          
          <!-- Auto-dismiss progress bar -->
          <div class="progress-bar"></div>
        </div>
      }
    </div>
  `,
  styles: [`
    .notification-container {
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-width: 400px;
    }

    .notification-toast {
      background: white;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      padding: 16px;
      position: relative;
      overflow: hidden;
      border-left: 4px solid;
    }

    .notification-toast.success {
      border-left-color: #28a745;
    }

    .notification-toast.failed {
      border-left-color: #dc3545;
    }

    .notification-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
    }

    .notification-icon {
      font-size: 20px;
    }

    .notification-toast.success .notification-icon {
      color: #28a745;
    }

    .notification-toast.failed .notification-icon {
      color: #dc3545;
    }

    .notification-title {
      font-weight: 600;
      flex: 1;
      color: #333;
    }

    .close-btn {
      background: none;
      border: none;
      font-size: 24px;
      line-height: 1;
      color: #999;
      cursor: pointer;
      padding: 0;
      width: 24px;
      height: 24px;
    }

    .close-btn:hover {
      color: #333;
    }

    .notification-body {
      margin-bottom: 8px;
    }

    .notification-message {
      margin: 0;
      color: #555;
      font-size: 14px;
    }

    .download-link {
      background: #007bff;
      color: white;
      border: none;
      padding: 6px 12px;
      border-radius: 4px;
      font-size: 13px;
      cursor: pointer;
      margin-top: 8px;
      display: inline-flex;
      align-items: center;
    }

    .download-link:hover {
      background: #0056b3;
    }

    .notification-footer {
      font-size: 12px;
      color: #999;
    }

    .progress-bar {
      position: absolute;
      bottom: 0;
      left: 0;
      height: 3px;
      background: currentColor;
      opacity: 0.3;
      animation: shrink 10s linear forwards;
    }

    @keyframes shrink {
      from { width: 100%; }
      to { width: 0%; }
    }

    @keyframes slide-in {
      from {
        transform: translateX(400px);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }

    .animate-slide-in {
      animation: slide-in 0.3s ease-out;
    }

    @media (max-width: 768px) {
      .notification-container {
        left: 20px;
        right: 20px;
        max-width: none;
      }
    }
  `]
})
export class NotificationToastComponent implements OnInit, OnDestroy {
  notifications = signal<NotificationWithId[]>([]);
  private subscription?: Subscription;
  private notificationIdCounter = 0;

  constructor(private notificationService: NotificationService) {}

  ngOnInit(): void {
    // Subscribe to notifications from WebSocket
    this.subscription = this.notificationService.getNotifications().subscribe(
      (notification) => {
        this.addNotification(notification);
      }
    );
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  private addNotification(notification: JobNotification): void {
    const id = ++this.notificationIdCounter;
    const notificationWithId: NotificationWithId = { ...notification, id };
    
    // Add to the top of the stack
    this.notifications.update(notifications => [notificationWithId, ...notifications]);
    
    // Auto-remove after 10 seconds
    setTimeout(() => {
      this.removeNotification(id);
    }, 10000);
  }

  removeNotification(id: number): void {
    this.notifications.update(notifications => 
      notifications.filter(n => n.id !== id)
    );
  }

  handleDownload(downloadUrl: string): void {
    // Trigger download
    window.open(downloadUrl, '_blank');
  }
}
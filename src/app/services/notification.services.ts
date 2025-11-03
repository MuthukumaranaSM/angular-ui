import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable, Subject } from 'rxjs';

export interface JobNotification {
  jobId: string;
  type: 'IMPORT' | 'EXPORT';
  status: 'SUCCESS' | 'FAILED';
  count: number;
  message: string;
  downloadUrl?: string | null;
  timestamp?: Date;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private socket: Socket;
  private notificationSubject = new Subject<JobNotification>();

  constructor() {
    // Connect to the WebSocket server (notifications namespace)
    this.socket = io('http://localhost:3001/notifications', {
      transports: ['websocket'],
      autoConnect: true,
    });

    // Listen for connection events
    this.socket.on('connect', () => {
      console.log('✅ WebSocket connected:', this.socket.id);
    });

    this.socket.on('disconnect', () => {
      console.log('❌ WebSocket disconnected');
    });

    // Listen for job completion notifications
    this.socket.on('jobComplete', (payload: JobNotification) => {
      console.log('🔔 Notification received:', payload);
      
      // Add timestamp for UI display
      const notificationWithTimestamp = {
        ...payload,
        timestamp: new Date()
      };
      
      this.notificationSubject.next(notificationWithTimestamp);
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ WebSocket connection error:', error);
    });
  }

  /**
   * Subscribe to job completion notifications
   */
  getNotifications(): Observable<JobNotification> {
    return this.notificationSubject.asObservable();
  }

  /**
   * Disconnect the socket (cleanup)
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
    }
  }
}
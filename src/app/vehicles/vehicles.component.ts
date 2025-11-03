import { Component, OnInit, signal, ChangeDetectionStrategy, Injectable } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; 
import { HttpClient, HttpErrorResponse } from '@angular/common/http'; 
import { Router, RouterLink, RouterLinkActive } from '@angular/router'; 
import { Apollo, gql } from 'apollo-angular';
import { lastValueFrom } from 'rxjs'; 
import { LIST_VEHICLES_GQL, SEARCH_VEHICLES_GQL, TRIGGER_EXPORT_MUTATION, UPDATE_VEHICLE_MUTATION, DELETE_VEHICLE } from '../graphql/vehicle.queries';
import { EditVehicleComponent } from '../edit-vehicle/edit-vehicle.component';

export interface Vehicle { 
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  car_make: string;
  car_model: string;
  vin: string;
  manufactured_date: string; 
  age_of_vehicle: number;
}

export interface UpdateVehiclePayload {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    car_make: string;
    car_model: string;
    vin: string;
    manufactured_date: string;
}

export interface PageInfo { 
  totalItems: number;
  totalPages: number;
  currentPage: number;
  itemsPerPage: number;
}

export interface PaginatedVehicles { 
  items: Vehicle[];
  pageInfo: PageInfo;
}

@Injectable({ providedIn: 'root' })
export class VehicleService {
  private readonly GRAPHQL_ENDPOINT = 'http://localhost:3000/graphql';
  private readonly REST_ENDPOINT = 'http://localhost:3001/batch/import';
  private readonly EXPORT_DOWNLOAD_BASE = 'http://localhost:3001/batch/download';

  constructor(private http: HttpClient, private apollo: Apollo) {}

  // ... (fetch, updateVehicle, uploadImportFile, triggerExport methods remain the same) ...

  async fetch(query: string, page: number, limit: number): Promise<PaginatedVehicles> {
    
    const isSearch = query && query.length > 0;
    const GQL_QUERY = isSearch ? SEARCH_VEHICLES_GQL : LIST_VEHICLES_GQL;

    const variables = {
      query: isSearch ? query : undefined,
      page,
      limit,
    };

    try {
      const result = await lastValueFrom(this.apollo.query<any>({
        query: GQL_QUERY,
        variables: variables,
        fetchPolicy: 'network-only'
      }));
      
      const data = result.data.result;
      
      return {
        items: data.items,
        pageInfo: data.pageInfo,
      };

    } catch (error) {
      console.error("GraphQL Fetch Error:", error);
      throw new Error("Failed to fetch vehicle data.");
    }
  }

async updateVehicle(payload: UpdateVehiclePayload): Promise<Vehicle> {
  try {
    const result = await lastValueFrom(
      this.apollo.mutate<any>({
        mutation: gql`
          mutation UpdateVehicle($id: String!, $updateVehicleInput: UpdateVehicleInput!) {
            updateeVehicle(id: $id, updateVehicleInput: $updateVehicleInput) {
              id
              first_name
              last_name
              email
              car_make
              car_model
              vin
              manufactured_date
              age_of_vehicle
            }
          }
        `,
        variables: {
          id: payload.id.toString(),
          updateVehicleInput: {
            first_name: payload.first_name,
            last_name: payload.last_name,
            email: payload.email,
            car_make: payload.car_make,
            car_model: payload.car_model,
            vin: payload.vin, 
            manufactured_date: payload.manufactured_date,
          },
        },
      })
    );

    await this.apollo.client.refetchQueries({ include: ['ListVehicles', 'SearchVehicles'] });
    return result.data.updateeVehicle;
  } catch (error) {
    console.error('GraphQL Update Error:', error);
    throw new Error('Failed to update vehicle data.');
  }
}


async deleteVehicle(id: number): Promise<void> {
  try {
    const result = await lastValueFrom(
      this.apollo.mutate<any>({
        mutation: DELETE_VEHICLE,
        variables: { id: Number(id) }, // ✅ force it to be a number
      })
    );

    console.log('Delete mutation result:', result);

    if (result.errors) {
      throw new Error(result.errors[0].message);
    }

    await this.apollo.client.refetchQueries({
      include: ['ListVehicles', 'SearchVehicles'],
    });
  } catch (error) {
    console.error('GraphQL Delete Error:', error);
    throw new Error('Failed to delete vehicle.');
  }
}




    async uploadImportFile(file: File): Promise<{ jobId: string, message: string }> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    
    return lastValueFrom(this.http.post<{ jobId: string, message: string }>(
      this.REST_ENDPOINT, 
      formData
    ));
  }
  
    async triggerExport(minAge: number): Promise<{ jobId: string, message: string }> {
    console.log(`Export job triggered for age > ${minAge} via GraphQL mutation.`);
    
    try {
      const result = await lastValueFrom(
        this.apollo.mutate<any>({
          mutation: TRIGGER_EXPORT_MUTATION, 
          variables: { minAge },
        })
      );
      // Assuming the backend returns { triggerExport: { jobId, message } }
      return result.data.triggerExport; 

    } catch (error: any) {
      console.error('GraphQL Export Trigger Error:', error);
      // Apollo errors wrap the inner error, handle appropriately
      throw new Error(error.message || 'Failed to trigger export job.');
    }
  }

  // --- REAL IMPLEMENTATION OF BATCH EXPORT DOWNLOAD (PHASE 1) ---
// --- START REPLACEMENT for downloadFile method in VehicleService ---
async downloadFile(jobId: string): Promise<void> {
    // URL construction is correct: http://localhost:3001/batch/download/JOB_ID
    const url = `${this.EXPORT_DOWNLOAD_BASE}/${jobId}`; 

    try {
        // Use responseType: 'blob' to handle binary file data (CSV)
        const response = await lastValueFrom(
            this.http.get(url, { observe: 'response', responseType: 'blob' })
        );
        
        // 1. Get the filename from the Content-Disposition header
        const contentDisposition = response.headers.get('Content-Disposition');
        const defaultFilename = `vehicle_export_${jobId}.csv`;
        
        const filenameMatch = contentDisposition && contentDisposition.match(/filename="(.+?)"/);
        const filename = filenameMatch ? filenameMatch[1] : defaultFilename;

        // 2. Create a temporary URL for the Blob
        const blob = response.body;
        // CRITICAL: response.body might be null, cast to handle TypeScript warning
        const downloadUrl = window.URL.createObjectURL(blob as Blob); 
        
        // 3. Trigger the programmatic download
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = filename; 
        document.body.appendChild(a);
        a.click();
        
        // Clean up
        a.remove();
        window.URL.revokeObjectURL(downloadUrl);

    } catch (error) {
        // --- Error Handling: Catches all non-2xx status codes (404, 500, etc.) ---
        if (error instanceof HttpErrorResponse) {
            
            // Check for the specific 404 (File not ready) case
            if (error.status === 404) {
                // The server sends a JSON error body: { "statusCode": 404, "message": "..." }
                // We need to read the error body (which is an ArrayBuffer/Blob for 'blob' responseType)
                const errorText = await (error.error as Blob).text();
                
                try {
                    const errorJson = JSON.parse(errorText);
                    
                    // Throw the specific message from the NestJS backend
                    throw new Error(errorJson.message || `Server Error (${error.status}).`); 
                } catch {
                    // Fallback if JSON parsing fails (e.g., if the body was empty)
                    throw new Error("Export file not found or the job hasn't completed yet.");
                }
            }
            
            // Handle other server errors (e.g., 500 Internal Server Error)
            throw new Error(`Server error (${error.status}). Failed to download file.`);
        }
        
        // Handle network errors or other unexpected issues
        throw new Error('An unexpected error occurred during the download process.');
    }
}
// --- END REPLACEMENT for downloadFile method in VehicleService ---
}

@Component({
  selector: 'app-vehicles',
  standalone: true,
  // CRITICAL FIX: Include FormsModule for [(ngModel)] and Router dependencies
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive, EditVehicleComponent], 
  
  templateUrl: './vehicles.component.html', 
  styleUrls: ['./vehicles.component.css'], 
  
  changeDetection: ChangeDetectionStrategy.OnPush,
})

export class VehiclesComponent implements OnInit {
  
  vehicles = signal<Vehicle[]>([]);
  pageInfo = signal<PageInfo>({ totalItems: 0, totalPages: 1, currentPage: 1, itemsPerPage: 100 });
  isLoading = signal(false);
  
  isEditModalOpen = signal(false);
  selectedVehicle = signal<Vehicle | null>(null); 

  
  searchQuery: string = '';

  constructor(private vehicleService: VehicleService, private router: Router) {}
  
  ngOnInit() {
    this.loadData();
  }

  async loadData(page: number = this.pageInfo().currentPage) {
    this.isLoading.set(true);
    const limit = this.pageInfo().itemsPerPage;
    
    try {
      const data = await this.vehicleService.fetch(this.searchQuery, page, limit); 
      
      this.vehicles.set(data.items);
      this.pageInfo.set(data.pageInfo);
      
    } catch (error) {
      console.error("GraphQL Fetch Error:", error);
    } finally {
      this.isLoading.set(false);
    }
  }

  goToPage(page: number) {
    this.loadData(page);
  }

  // --- CRUD Action Methods ---
  
  editVehicle(vehicle: Vehicle) {
    this.selectedVehicle.set(vehicle);
    this.isEditModalOpen.set(true); 
  }

  // Closes the modal
  closeEditModal() {
    this.isEditModalOpen.set(false);
    this.selectedVehicle.set(null); // Clear selected state
  }
  
  // Called by the modal after a successful update mutation
  handleRecordUpdated() {
    this.closeEditModal();
    this.loadData(this.pageInfo().currentPage); // Reload the current page to show changes
  }

async deleteVehicle(vehicle: Vehicle) {
  const confirmDelete = confirm(
    `Are you sure you want to delete vehicle ID: ${vehicle.id}?`
  );

  if (!confirmDelete) return;

  try {
    await this.vehicleService.deleteVehicle(vehicle.id);
    alert(`Vehicle ID ${vehicle.id} deleted successfully.`);
    this.loadData(); // Refresh the table
  } catch (error) {
    console.error('Delete failed:', error);
    alert('Failed to delete vehicle.');
  }
}

}

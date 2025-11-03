export interface Vehicle {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    car_make: string;
    car_model: string;
    car_model_year?: number;
    vin?: string;
}

export interface UpdateVehiclePayload extends Partial<Vehicle> {
    id: number;  // id is required for updates
}
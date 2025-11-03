import { gql } from 'apollo-angular';

// --- Shared GraphQL Field Fragment ---
// Define a reusable set of fields for the Vehicle entity.
const VEHICLE_FIELDS = gql`
  fragment VehicleFields on Vehicle {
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
`;

// --- Query 1: List all vehicles with pagination ---
export const LIST_VEHICLES_GQL = gql`
  query ListVehicles($page: Int!, $limit: Int!) {
    result: listVehicles(paginationInput: { page: $page, limit: $limit }) {
      items {
        ...VehicleFields
      }
      pageInfo {
        totalItems
        totalPages
        currentPage
        itemsPerPage
      }
    }
  }
  ${VEHICLE_FIELDS}
`;

// --- Query 2: Search vehicles by wildcard query ---
export const SEARCH_VEHICLES_GQL = gql`
  query SearchVehicles($query: String!, $page: Int!, $limit: Int!) {
    result: searchVehicles(query: $query, paginationInput: { page: $page, limit: $limit }) {
      items {
        ...VehicleFields
      }
      pageInfo {
        totalItems
        totalPages
        currentPage
        itemsPerPage
      }
    }
  }
  ${VEHICLE_FIELDS}
`;

// --- Mutation 1: Placeholder for Export Trigger (for later use) ---
export const TRIGGER_EXPORT_MUTATION = gql`
  mutation TriggerExport($minAge: Int!) {
    triggerExport(minAge: $minAge) {
      jobId
      message
    }
  }
`;

export const UPDATE_VEHICLE_MUTATION = gql`
  mutation UpdateeVehicle($id: String!, $updateVehicleInput: UpdateVehicleInput!) {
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
`;

export const DELETE_VEHICLE = gql`
  mutation RemoveVehicle($id: Int!) {
    removeVehicle(id: $id) {
      id
      first_name
      car_make
    }
  }
`;



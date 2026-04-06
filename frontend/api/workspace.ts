import type {
  AddRegionCourtRequest,
  AssignSubordinateLawyerRequest,
  CreateClientRequest,
  CreateClientTaskRequest,
  CreateLawyerRequest,
  DeleteClientRequest,
  DeleteClientTaskRequest,
  DeleteLawyerRequest,
  DeleteRegionCourtRequest,
  DiscardPendingNewCourtsRequest,
  RemoveClientDocumentRequest,
  RemovePendingCourtRequest,
  RemoveRegionDocumentRequest,
  RemoveSubordinateLawyerRequest,
  SaveRegionCourtRequest,
  ToggleLawyerRegionRequest,
  UploadClientDocumentRequest,
  UploadRegionDocumentRequest,
  UpdateAccountRequest,
  UpdateClientLawyerRequest,
  UpdateClientProfileRequest,
  UpdateClientTaskRequest,
  UpdateLawyerRegionalStatusRequest,
  WorkspaceBootstrapResponse,
  WorkspaceMutationPatch,
  WorkspaceRepositoryContract
} from "./contracts";
import { ApiClient } from "./client";

export function createWorkspaceApi(client: ApiClient): WorkspaceRepositoryContract {
  return {
    getBootstrapData() {
      return client.get<WorkspaceBootstrapResponse>("/workspace/bootstrap");
    },
    updateAccount(_snapshot: unknown, payload: UpdateAccountRequest) {
      return client.post<WorkspaceMutationPatch, UpdateAccountRequest>("/workspace/account/update", payload);
    },
    createClient(_snapshot: unknown, payload: CreateClientRequest) {
      return client.post<WorkspaceMutationPatch, CreateClientRequest>("/workspace/clients/create", payload);
    },
    updateClientProfile(_snapshot: unknown, payload: UpdateClientProfileRequest) {
      return client.post<WorkspaceMutationPatch, UpdateClientProfileRequest>("/workspace/clients/update", payload);
    },
    deleteClient(_snapshot: unknown, payload: DeleteClientRequest) {
      return client.post<WorkspaceMutationPatch, DeleteClientRequest>("/workspace/clients/delete", payload);
    },
    removeClientDocument(_snapshot: unknown, payload: RemoveClientDocumentRequest) {
      return client.post<WorkspaceMutationPatch, RemoveClientDocumentRequest>("/workspace/clients/documents/delete", payload);
    },
    uploadClientDocument(_snapshot: unknown, payload: UploadClientDocumentRequest) {
      const formData = new FormData();
      formData.append("clientId", payload.clientId);
      formData.append("file", payload.file);
      if (payload.category) {
        formData.append("category", payload.category);
      }
      if (payload.temporaryDocumentId) {
        formData.append("temporaryDocumentId", payload.temporaryDocumentId);
      }
      return client.postForm<WorkspaceMutationPatch>("/workspace/clients/documents/upload", formData);
    },
    removeRegionDocument(_snapshot: unknown, payload: RemoveRegionDocumentRequest) {
      return client.post<WorkspaceMutationPatch, RemoveRegionDocumentRequest>("/workspace/regions/documents/delete", payload);
    },
    uploadRegionDocument(_snapshot: unknown, payload: UploadRegionDocumentRequest) {
      const formData = new FormData();
      formData.append("regionIdent", payload.regionIdent);
      formData.append("file", payload.file);
      if (payload.category) {
        formData.append("category", payload.category);
      }
      if (payload.temporaryDocumentId) {
        formData.append("temporaryDocumentId", payload.temporaryDocumentId);
      }
      return client.postForm<WorkspaceMutationPatch>("/workspace/regions/documents/upload", formData);
    },
    discardPendingNewCourts(_snapshot: unknown, payload: DiscardPendingNewCourtsRequest = {}) {
      return client.post<WorkspaceMutationPatch, DiscardPendingNewCourtsRequest>("/workspace/courts/pending/discard", payload);
    },
    removePendingCourt(_snapshot: unknown, payload: RemovePendingCourtRequest) {
      return client.post<WorkspaceMutationPatch, RemovePendingCourtRequest>("/workspace/courts/pending/delete", payload);
    },
    saveRegionCourt(_snapshot: unknown, payload: SaveRegionCourtRequest) {
      return client.post<WorkspaceMutationPatch, SaveRegionCourtRequest>("/workspace/courts/update", payload);
    },
    deleteRegionCourt(_snapshot: unknown, payload: DeleteRegionCourtRequest) {
      return client.post<WorkspaceMutationPatch, DeleteRegionCourtRequest>("/workspace/courts/delete", payload);
    },
    addRegionCourt(_snapshot: unknown, payload: AddRegionCourtRequest) {
      return client.post<WorkspaceMutationPatch, AddRegionCourtRequest>("/workspace/courts/create", payload);
    },
    createLawyer(_snapshot: unknown, payload: CreateLawyerRequest) {
      return client.post<WorkspaceMutationPatch, CreateLawyerRequest>("/workspace/lawyers/create", payload);
    },
    deleteLawyer(_snapshot: unknown, payload: DeleteLawyerRequest) {
      return client.post<WorkspaceMutationPatch, DeleteLawyerRequest>("/workspace/lawyers/delete", payload);
    },
    createClientTask(_snapshot: unknown, payload: CreateClientTaskRequest) {
      return client.post<WorkspaceMutationPatch, CreateClientTaskRequest>("/workspace/tasks/create", payload);
    },
    updateClientTask(_snapshot: unknown, payload: UpdateClientTaskRequest) {
      return client.post<WorkspaceMutationPatch, UpdateClientTaskRequest>("/workspace/tasks/update", payload);
    },
    deleteClientTask(_snapshot: unknown, payload: DeleteClientTaskRequest) {
      return client.post<WorkspaceMutationPatch, DeleteClientTaskRequest>("/workspace/tasks/delete", payload);
    },
    updateLawyerRegionalStatus(_snapshot: unknown, payload: UpdateLawyerRegionalStatusRequest) {
      return client.post<WorkspaceMutationPatch, UpdateLawyerRegionalStatusRequest>("/workspace/lawyers/regional-status", payload);
    },
    toggleLawyerRegion(_snapshot: unknown, payload: ToggleLawyerRegionRequest) {
      return client.post<WorkspaceMutationPatch, ToggleLawyerRegionRequest>("/workspace/lawyers/regions/toggle", payload);
    },
    assignSubordinateLawyer(_snapshot: unknown, payload: AssignSubordinateLawyerRequest) {
      return client.post<WorkspaceMutationPatch, AssignSubordinateLawyerRequest>("/workspace/lawyers/subordinates/assign", payload);
    },
    removeSubordinateLawyer(_snapshot: unknown, payload: RemoveSubordinateLawyerRequest) {
      return client.post<WorkspaceMutationPatch, RemoveSubordinateLawyerRequest>("/workspace/lawyers/subordinates/remove", payload);
    },
    updateClientLawyer(_snapshot: unknown, payload: UpdateClientLawyerRequest) {
      return client.post<WorkspaceMutationPatch, UpdateClientLawyerRequest>("/workspace/clients/lawyer/update", payload);
    }
  };
}

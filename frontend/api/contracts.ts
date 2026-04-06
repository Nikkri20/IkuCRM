import type { components, paths } from "../types/generated/api";

type JsonRequestBody<T> = T extends {
  requestBody?: {
    content: {
      "application/json": infer TBody;
    };
  };
}
  ? TBody
  : never;

type JsonResponse<T> = T extends {
  responses: {
    200: {
      content: {
        "application/json": infer TBody;
      };
    };
  };
}
  ? TBody
  : never;

type AuthBootstrapOperation = paths["/auth/bootstrap"]["get"];
type RequestLoginCodeOperation = paths["/auth/request-code"]["post"];
type VerifyLoginCodeOperation = paths["/auth/verify-code"]["post"];
type WorkspaceBootstrapOperation = paths["/workspace/bootstrap"]["get"];

export type ApiComponents = components;
export type ApiPaths = paths;
export type ApiSchemas = ApiComponents["schemas"];

export type AccountDto = ApiSchemas["AccountDto"];
export type WorkspaceMutationPatch = ApiSchemas["WorkspaceMutationPatch"];
export type AuthBootstrapResponse = JsonResponse<AuthBootstrapOperation>;
export type AuthRequestCodeRequest = JsonRequestBody<RequestLoginCodeOperation>;
export type AuthVerifyCodeRequest = JsonRequestBody<VerifyLoginCodeOperation>;
export type GenericOkResponse = JsonResponse<RequestLoginCodeOperation>;
export type WorkspaceBootstrapResponse = JsonResponse<WorkspaceBootstrapOperation>;

export interface UpdateAccountRequest {
  avatarUrl?: string;
}

export interface CreateClientDraft {
  fullName: string;
  phone: string;
  email: string;
  regionName: string;
  regionIdent: string;
  city: string;
  statusKey: string;
  telegram: string;
  vk: string;
  lawyerId: string;
}

export interface UpdateClientProfileDraft {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  statusKey: string;
  telegram: string;
  vk: string;
}

export interface DocumentDraft {
  id: string;
  name: string;
  category: string;
  updatedAt: string;
}

export interface CreateClientRequest {
  draft: CreateClientDraft;
  avatarUrl: string;
  documents: DocumentDraft[];
}

export interface UpdateClientProfileRequest {
  clientId: string;
  draft: UpdateClientProfileDraft;
  avatarUrl: string;
}

export interface DeleteClientRequest {
  clientId: string;
}

export interface RemoveClientDocumentRequest {
  clientId: string;
  documentId: string;
  isUploaded?: boolean;
}

export interface RemoveRegionDocumentRequest {
  regionIdent: string;
  documentId: string;
  isUploaded?: boolean;
}

export interface UploadClientDocumentRequest {
  clientId: string;
  file: File;
  category?: string;
  temporaryDocumentId?: string;
}

export interface UploadRegionDocumentRequest {
  regionIdent: string;
  file: File;
  category?: string;
  temporaryDocumentId?: string;
}

export type DiscardPendingNewCourtsRequest = Record<string, never>;

export interface RemovePendingCourtRequest {
  courtId: string;
}

export interface SaveRegionCourtRequest {
  regionIdent: string;
  courtId: string;
  name: string;
  address: string;
  note: string;
}

export interface DeleteRegionCourtRequest {
  regionIdent: string;
  courtId: string;
}

export interface AddRegionCourtRequest {
  regionIdent: string;
  regionName?: string;
  newRegionLabel?: string;
  courtId?: string;
  newCourtLabel?: string;
}

export interface CreateLawyerDraft {
  fullName: string;
  email: string;
  isRegional: boolean;
  regionIdents: string[];
}

export interface CreateLawyerRequest {
  draft: CreateLawyerDraft;
  avatarUrl: string;
}

export interface DeleteLawyerRequest {
  lawyerId: string;
}

export interface UpdateLawyerRegionalStatusRequest {
  lawyerId: string;
  isRegional: boolean;
}

export interface ToggleLawyerRegionRequest {
  lawyerId: string;
  regionIdent: string;
}

export interface AssignSubordinateLawyerRequest {
  managerLawyerId: string;
  subordinateLawyerId: string;
}

export interface RemoveSubordinateLawyerRequest {
  managerLawyerId: string;
  subordinateLawyerId: string;
}

export interface UpdateClientLawyerRequest {
  clientId: string;
  lawyerId: string;
}

export interface TaskAttachmentDraft {
  id: string;
  name: string;
  category: string;
  updatedAt: string;
}

export interface ClientTaskDraft {
  title: string;
  description: string;
  dueDate: string;
  attachments: TaskAttachmentDraft[];
}

export interface CreateClientTaskRequest {
  clientId: string;
  draft: ClientTaskDraft;
}

export interface UpdateClientTaskRequest {
  taskId: string;
  clientId: string;
  draft: ClientTaskDraft;
}

export interface DeleteClientTaskRequest {
  taskId: string;
}

export type WorkspaceMutationMethod =
  | "updateAccount"
  | "createClient"
  | "updateClientProfile"
  | "deleteClient"
  | "removeClientDocument"
  | "uploadClientDocument"
  | "removeRegionDocument"
  | "uploadRegionDocument"
  | "discardPendingNewCourts"
  | "removePendingCourt"
  | "saveRegionCourt"
  | "deleteRegionCourt"
  | "addRegionCourt"
  | "createLawyer"
  | "deleteLawyer"
  | "createClientTask"
  | "updateClientTask"
  | "deleteClientTask"
  | "updateLawyerRegionalStatus"
  | "toggleLawyerRegion"
  | "assignSubordinateLawyer"
  | "removeSubordinateLawyer"
  | "updateClientLawyer";

export interface WorkspaceMutationPayloadMap {
  updateAccount: UpdateAccountRequest;
  createClient: CreateClientRequest;
  updateClientProfile: UpdateClientProfileRequest;
  deleteClient: DeleteClientRequest;
  removeClientDocument: RemoveClientDocumentRequest;
  uploadClientDocument: UploadClientDocumentRequest;
  removeRegionDocument: RemoveRegionDocumentRequest;
  uploadRegionDocument: UploadRegionDocumentRequest;
  discardPendingNewCourts: DiscardPendingNewCourtsRequest;
  removePendingCourt: RemovePendingCourtRequest;
  saveRegionCourt: SaveRegionCourtRequest;
  deleteRegionCourt: DeleteRegionCourtRequest;
  addRegionCourt: AddRegionCourtRequest;
  createLawyer: CreateLawyerRequest;
  deleteLawyer: DeleteLawyerRequest;
  createClientTask: CreateClientTaskRequest;
  updateClientTask: UpdateClientTaskRequest;
  deleteClientTask: DeleteClientTaskRequest;
  updateLawyerRegionalStatus: UpdateLawyerRegionalStatusRequest;
  toggleLawyerRegion: ToggleLawyerRegionRequest;
  assignSubordinateLawyer: AssignSubordinateLawyerRequest;
  removeSubordinateLawyer: RemoveSubordinateLawyerRequest;
  updateClientLawyer: UpdateClientLawyerRequest;
}

export interface AuthRepositoryContract {
  getBootstrapData(): Promise<AuthBootstrapResponse>;
  requestLoginCode(payload: AuthRequestCodeRequest): Promise<GenericOkResponse>;
  verifyLoginCode(payload: AuthVerifyCodeRequest): Promise<GenericOkResponse>;
}

export interface WorkspaceRepositoryContract {
  getBootstrapData(): Promise<WorkspaceBootstrapResponse>;
  updateAccount(snapshot: unknown, payload: UpdateAccountRequest): Promise<WorkspaceMutationPatch>;
  createClient(snapshot: unknown, payload: CreateClientRequest): Promise<WorkspaceMutationPatch>;
  updateClientProfile(snapshot: unknown, payload: UpdateClientProfileRequest): Promise<WorkspaceMutationPatch>;
  deleteClient(snapshot: unknown, payload: DeleteClientRequest): Promise<WorkspaceMutationPatch>;
  removeClientDocument(snapshot: unknown, payload: RemoveClientDocumentRequest): Promise<WorkspaceMutationPatch>;
  uploadClientDocument(snapshot: unknown, payload: UploadClientDocumentRequest): Promise<WorkspaceMutationPatch>;
  removeRegionDocument(snapshot: unknown, payload: RemoveRegionDocumentRequest): Promise<WorkspaceMutationPatch>;
  uploadRegionDocument(snapshot: unknown, payload: UploadRegionDocumentRequest): Promise<WorkspaceMutationPatch>;
  discardPendingNewCourts(snapshot: unknown, payload?: DiscardPendingNewCourtsRequest): Promise<WorkspaceMutationPatch>;
  removePendingCourt(snapshot: unknown, payload: RemovePendingCourtRequest): Promise<WorkspaceMutationPatch>;
  saveRegionCourt(snapshot: unknown, payload: SaveRegionCourtRequest): Promise<WorkspaceMutationPatch>;
  deleteRegionCourt(snapshot: unknown, payload: DeleteRegionCourtRequest): Promise<WorkspaceMutationPatch>;
  addRegionCourt(snapshot: unknown, payload: AddRegionCourtRequest): Promise<WorkspaceMutationPatch>;
  createLawyer(snapshot: unknown, payload: CreateLawyerRequest): Promise<WorkspaceMutationPatch>;
  deleteLawyer(snapshot: unknown, payload: DeleteLawyerRequest): Promise<WorkspaceMutationPatch>;
  createClientTask(snapshot: unknown, payload: CreateClientTaskRequest): Promise<WorkspaceMutationPatch>;
  updateClientTask(snapshot: unknown, payload: UpdateClientTaskRequest): Promise<WorkspaceMutationPatch>;
  deleteClientTask(snapshot: unknown, payload: DeleteClientTaskRequest): Promise<WorkspaceMutationPatch>;
  updateLawyerRegionalStatus(snapshot: unknown, payload: UpdateLawyerRegionalStatusRequest): Promise<WorkspaceMutationPatch>;
  toggleLawyerRegion(snapshot: unknown, payload: ToggleLawyerRegionRequest): Promise<WorkspaceMutationPatch>;
  assignSubordinateLawyer(snapshot: unknown, payload: AssignSubordinateLawyerRequest): Promise<WorkspaceMutationPatch>;
  removeSubordinateLawyer(snapshot: unknown, payload: RemoveSubordinateLawyerRequest): Promise<WorkspaceMutationPatch>;
  updateClientLawyer(snapshot: unknown, payload: UpdateClientLawyerRequest): Promise<WorkspaceMutationPatch>;
}

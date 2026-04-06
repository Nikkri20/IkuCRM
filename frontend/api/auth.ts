import type {
  AuthBootstrapResponse,
  AuthRepositoryContract,
  AuthRequestCodeRequest,
  AuthVerifyCodeRequest,
  GenericOkResponse
} from "./contracts";
import { ApiClient } from "./client";

export function createAuthApi(client: ApiClient): AuthRepositoryContract {
  return {
    getBootstrapData() {
      return client.get<AuthBootstrapResponse>("/auth/bootstrap");
    },
    requestLoginCode(payload: AuthRequestCodeRequest) {
      return client.post<GenericOkResponse, AuthRequestCodeRequest>("/auth/request-code", payload);
    },
    verifyLoginCode(payload: AuthVerifyCodeRequest) {
      return client.post<GenericOkResponse, AuthVerifyCodeRequest>("/auth/verify-code", payload);
    }
  };
}

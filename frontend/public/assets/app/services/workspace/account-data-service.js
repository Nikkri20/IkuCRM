function createAccountDataService() {
  return {
    updateAccount(snapshot, payload) {
      return {
        account: {
          ...(snapshot.account || {}),
          avatarUrl: payload.avatarUrl || snapshot.account?.avatarUrl || ""
        }
      };
    }
  };
}

const workspaceAccountDataService = {
  createAccountDataService
};

export { createAccountDataService, workspaceAccountDataService };

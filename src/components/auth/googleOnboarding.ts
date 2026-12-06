let pendingCredential: string | undefined;

export function setPendingGoogleCredential(credential: string | undefined) {
  pendingCredential = credential;
}

export function getPendingGoogleCredential() {
  return pendingCredential;
}

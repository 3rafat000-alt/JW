export interface StoragePort {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  getSession(key: string): string | null;
  setSession(key: string, value: string): void;
  removeSession(key: string): void;
}

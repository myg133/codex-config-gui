import type { ConfigToml } from '$types/config';

export function configToJson(config: ConfigToml): string {
  return JSON.stringify(config);
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 10);
}
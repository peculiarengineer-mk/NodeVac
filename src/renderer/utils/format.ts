export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  
  return `${Math.floor(diffDays / 365)} years ago`;
}

export function formatPath(path: string, maxLength: number = 50): string {
  if (path.length <= maxLength) return path;
  
  const parts = path.split('/');
  const fileName = parts[parts.length - 1];
  
  if (fileName.length >= maxLength) {
    return `.../${fileName.substring(0, maxLength - 4)}...`;
  }
  
  let result = fileName;
  for (let i = parts.length - 2; i >= 0; i--) {
    const newResult = `${parts[i]}/${result}`;
    if (newResult.length > maxLength) {
      return `.../${result}`;
    }
    result = newResult;
  }
  
  return result;
}

export function getSizeColor(bytes: number): string {
  const gb = 1024 * 1024 * 1024;
  const mb500 = 500 * 1024 * 1024;
  
  if (bytes > gb) return 'text-red-600';
  if (bytes > mb500) return 'text-yellow-600';
  return 'text-gray-600';
}

export function getSizeBadge(bytes: number): { color: string; label: string } | null {
  const gb = 1024 * 1024 * 1024;
  const mb500 = 500 * 1024 * 1024;
  
  if (bytes > gb) {
    return { color: 'bg-red-100 text-red-800', label: 'Huge' };
  }
  if (bytes > mb500) {
    return { color: 'bg-yellow-100 text-yellow-800', label: 'Large' };
  }
  return null;
}
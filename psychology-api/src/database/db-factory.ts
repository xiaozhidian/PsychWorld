import { config } from '../config';

let dbType: 'sqlite' | 'mysql' = 'sqlite';

export function setDatabaseType(type: 'sqlite' | 'mysql'): void {
  dbType = type;
}

export function getDatabaseType(): 'sqlite' | 'mysql' {
  const envType = process.env.DB_TYPE || (config.nodeEnv === 'production' ? 'mysql' : 'sqlite');
  return envType === 'mysql' ? 'mysql' : 'sqlite';
}

export function isMySQL(): boolean {
  return getDatabaseType() === 'mysql';
}

export function isSQLite(): boolean {
  return getDatabaseType() === 'sqlite';
}

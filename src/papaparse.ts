import { appendFileSync, readFileSync, writeFileSync } from 'fs';
import Papa from 'papaparse';

export function writeCSV<T>(filePath: string, data: T[]) {
  const content = Papa.unparse(data, {
    header: true,
    quotes: false,
  });
  writeFileSync(filePath, content);
}

export function appendCSV<T>(filePath: string, data: T[]) {
  const content = Papa.unparse(data, {
    header: false,
    quotes: false,
  });
  appendFileSync(filePath, content + '\n');
}

export function parseCSV<T>(filePath: string): T[] {
  const content = readFileSync(filePath, 'utf-8');

  const result = Papa.parse<T>(content, {
    header: true,
    skipEmptyLines: true,
  });

  return result.data;
}

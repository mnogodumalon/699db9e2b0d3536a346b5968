// AUTOMATICALLY GENERATED SERVICE
import { APP_IDS } from '@/types/app';
import type { LebensmittelStammdaten, ZutatenMitNaehrwerten, NaehrwertAnalyse } from '@/types/app';

// Base Configuration
const API_BASE_URL = 'https://my.living-apps.de/rest';

// --- HELPER FUNCTIONS ---
export function extractRecordId(url: string | null | undefined): string | null {
  if (!url) return null;
  // Extrahiere die letzten 24 Hex-Zeichen mit Regex
  const match = url.match(/([a-f0-9]{24})$/i);
  return match ? match[1] : null;
}

export function createRecordUrl(appId: string, recordId: string): string {
  return `https://my.living-apps.de/rest/apps/${appId}/records/${recordId}`;
}

async function callApi(method: string, endpoint: string, data?: any) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',  // Nutze Session Cookies für Auth
    body: data ? JSON.stringify(data) : undefined
  });
  if (!response.ok) throw new Error(await response.text());
  // DELETE returns often empty body or simple status
  if (method === 'DELETE') return true;
  return response.json();
}

export class LivingAppsService {
  // --- LEBENSMITTEL_STAMMDATEN ---
  static async getLebensmittelStammdaten(): Promise<LebensmittelStammdaten[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.LEBENSMITTEL_STAMMDATEN}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getLebensmittelStammdatenEntry(id: string): Promise<LebensmittelStammdaten | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.LEBENSMITTEL_STAMMDATEN}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createLebensmittelStammdatenEntry(fields: LebensmittelStammdaten['fields']) {
    return callApi('POST', `/apps/${APP_IDS.LEBENSMITTEL_STAMMDATEN}/records`, { fields });
  }
  static async updateLebensmittelStammdatenEntry(id: string, fields: Partial<LebensmittelStammdaten['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.LEBENSMITTEL_STAMMDATEN}/records/${id}`, { fields });
  }
  static async deleteLebensmittelStammdatenEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.LEBENSMITTEL_STAMMDATEN}/records/${id}`);
  }

  // --- ZUTATEN_MIT_NAEHRWERTEN ---
  static async getZutatenMitNaehrwerten(): Promise<ZutatenMitNaehrwerten[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.ZUTATEN_MIT_NAEHRWERTEN}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getZutatenMitNaehrwertenEntry(id: string): Promise<ZutatenMitNaehrwerten | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.ZUTATEN_MIT_NAEHRWERTEN}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createZutatenMitNaehrwertenEntry(fields: ZutatenMitNaehrwerten['fields']) {
    return callApi('POST', `/apps/${APP_IDS.ZUTATEN_MIT_NAEHRWERTEN}/records`, { fields });
  }
  static async updateZutatenMitNaehrwertenEntry(id: string, fields: Partial<ZutatenMitNaehrwerten['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.ZUTATEN_MIT_NAEHRWERTEN}/records/${id}`, { fields });
  }
  static async deleteZutatenMitNaehrwertenEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.ZUTATEN_MIT_NAEHRWERTEN}/records/${id}`);
  }

  // --- NAEHRWERT_ANALYSE ---
  static async getNaehrwertAnalyse(): Promise<NaehrwertAnalyse[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.NAEHRWERT_ANALYSE}/records`);
    return Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    }));
  }
  static async getNaehrwertAnalyseEntry(id: string): Promise<NaehrwertAnalyse | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.NAEHRWERT_ANALYSE}/records/${id}`);
    return { record_id: data.id, ...data };
  }
  static async createNaehrwertAnalyseEntry(fields: NaehrwertAnalyse['fields']) {
    return callApi('POST', `/apps/${APP_IDS.NAEHRWERT_ANALYSE}/records`, { fields });
  }
  static async updateNaehrwertAnalyseEntry(id: string, fields: Partial<NaehrwertAnalyse['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.NAEHRWERT_ANALYSE}/records/${id}`, { fields });
  }
  static async deleteNaehrwertAnalyseEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.NAEHRWERT_ANALYSE}/records/${id}`);
  }

}
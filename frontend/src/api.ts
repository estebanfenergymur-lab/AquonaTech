import { storage } from "@/src/utils/storage";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;
export const API = `${BASE}/api`;
export const TOKEN_KEY = "aquona_token";

async function authHeaders(): Promise<Record<string, string>> {
  const token = await storage.secureGet<string>(TOKEN_KEY, "");
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function handle(res: Response) {
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const detail = (data && data.detail) || "Error en la solicitud";
    throw new Error(typeof detail === "string" ? detail : "Error en la solicitud");
  }
  return data;
}

export const api = {
  async login(email: string, password: string) {
    const res = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    return handle(res);
  },
  async me() {
    const res = await fetch(`${API}/auth/me`, { headers: await authHeaders() });
    return handle(res);
  },
  async register(body: { name: string; email: string; password: string; role: string }) {
    const res = await fetch(`${API}/auth/register`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify(body),
    });
    return handle(res);
  },
  async getUsers() {
    const res = await fetch(`${API}/users`, { headers: await authHeaders() });
    return handle(res);
  },
  async searchClients(q: string) {
    const res = await fetch(`${API}/clients?q=${encodeURIComponent(q)}`, { headers: await authHeaders() });
    return handle(res);
  },
  async createClient(body: any) {
    const res = await fetch(`${API}/clients`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify(body),
    });
    return handle(res);
  },
  async integrationsStatus() {
    const res = await fetch(`${API}/integrations/status`, { headers: await authHeaders() });
    return handle(res);
  },
  async sendInfoges(reportId: string, body: { pdf_base64: string; username: string; password: string }) {
    const res = await fetch(`${API}/reports/${reportId}/send-infoges`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify(body),
    });
    return handle(res);
  },
  async getEcofrogTasks() {
    const res = await fetch(`${API}/ecofrog-tasks`, { headers: await authHeaders() });
    return handle(res);
  },
  async createEcofrogTask(body: { label: string }) {
    const res = await fetch(`${API}/ecofrog-tasks`, { method: "POST", headers: await authHeaders(), body: JSON.stringify(body) });
    return handle(res);
  },
  async updateEcofrogTask(id: string, body: { label: string }) {
    const res = await fetch(`${API}/ecofrog-tasks/${id}`, { method: "PUT", headers: await authHeaders(), body: JSON.stringify(body) });
    return handle(res);
  },
  async deleteEcofrogTask(id: string) {
    const res = await fetch(`${API}/ecofrog-tasks/${id}`, { method: "DELETE", headers: await authHeaders() });
    return handle(res);
  },
  async getResources() {
    const res = await fetch(`${API}/resources`, { headers: await authHeaders() });
    return handle(res);
  },
  async uploadInit(body: { file_name: string; mime?: string }) {
    const res = await fetch(`${API}/uploads/init`, { method: "POST", headers: await authHeaders(), body: JSON.stringify(body) });
    return handle(res);
  },
  async uploadChunk(body: { upload_id: string; index: number; data: string }) {
    const res = await fetch(`${API}/uploads/chunk`, { method: "POST", headers: await authHeaders(), body: JSON.stringify(body) });
    return handle(res);
  },
  async uploadComplete(body: { upload_id: string }) {
    const res = await fetch(`${API}/uploads/complete`, { method: "POST", headers: await authHeaders(), body: JSON.stringify(body) });
    return handle(res);
  },
  async resourceFileUrl(resId: string) {
    const token = await storage.secureGet<string>(TOKEN_KEY, "");
    return `${API}/resources/${resId}/file?token=${encodeURIComponent(token)}`;
  },
  async createResource(body: any) {
    const res = await fetch(`${API}/resources`, { method: "POST", headers: await authHeaders(), body: JSON.stringify(body) });
    return handle(res);
  },
  async updateResource(id: string, body: any) {
    const res = await fetch(`${API}/resources/${id}`, { method: "PUT", headers: await authHeaders(), body: JSON.stringify(body) });
    return handle(res);
  },
  async deleteResource(id: string) {
    const res = await fetch(`${API}/resources/${id}`, { method: "DELETE", headers: await authHeaders() });
    return handle(res);
  },
  async aiChat(session_id: string, message: string) {
    const res = await fetch(`${API}/ai/chat`, { method: "POST", headers: await authHeaders(), body: JSON.stringify({ session_id, message }) });
    return handle(res);
  },
  async aiChatHistory(session_id: string) {
    const res = await fetch(`${API}/ai/chat/${session_id}`, { headers: await authHeaders() });
    return handle(res);
  },
  async aiGenerateText(body: any) {
    const res = await fetch(`${API}/ai/generate-text`, { method: "POST", headers: await authHeaders(), body: JSON.stringify(body) });
    return handle(res);
  },
  async aiSummary(body: any) {
    const res = await fetch(`${API}/ai/summary`, { method: "POST", headers: await authHeaders(), body: JSON.stringify(body) });
    return handle(res);
  },
  async getTemplates() {
    const res = await fetch(`${API}/templates`, { headers: await authHeaders() });
    return handle(res);
  },
  async getTemplate(id: string) {
    const res = await fetch(`${API}/templates/${id}`, { headers: await authHeaders() });
    return handle(res);
  },
  async getPrices() {
    const res = await fetch(`${API}/prices`, { headers: await authHeaders() });
    return handle(res);
  },
  async createPrice(body: any) {
    const res = await fetch(`${API}/prices`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify(body),
    });
    return handle(res);
  },
  async updatePrice(id: string, body: any) {
    const res = await fetch(`${API}/prices/${id}`, {
      method: "PUT",
      headers: await authHeaders(),
      body: JSON.stringify(body),
    });
    return handle(res);
  },
  async deletePrice(id: string) {
    const res = await fetch(`${API}/prices/${id}`, {
      method: "DELETE",
      headers: await authHeaders(),
    });
    return handle(res);
  },
  async getLoadProducts() {
    const res = await fetch(`${API}/load-products`, { headers: await authHeaders() });
    return handle(res);
  },
  async createLoadProduct(body: { name: string; code: string }) {
    const res = await fetch(`${API}/load-products`, { method: "POST", headers: await authHeaders(), body: JSON.stringify(body) });
    return handle(res);
  },
  async updateLoadProduct(id: string, body: { name: string; code: string }) {
    const res = await fetch(`${API}/load-products/${id}`, { method: "PUT", headers: await authHeaders(), body: JSON.stringify(body) });
    return handle(res);
  },
  async deleteLoadProduct(id: string) {
    const res = await fetch(`${API}/load-products/${id}`, { method: "DELETE", headers: await authHeaders() });
    return handle(res);
  },
  async getLoadSheets() {
    const res = await fetch(`${API}/load-sheets`, { headers: await authHeaders() });
    return handle(res);
  },
  async createLoadSheet(body: any) {
    const res = await fetch(`${API}/load-sheets`, { method: "POST", headers: await authHeaders(), body: JSON.stringify(body) });
    return handle(res);
  },
  async deleteLoadSheet(id: string) {
    const res = await fetch(`${API}/load-sheets/${id}`, { method: "DELETE", headers: await authHeaders() });
    return handle(res);
  },
  async createReport(body: any) {
    const res = await fetch(`${API}/reports`, {
      method: "POST",
      headers: await authHeaders(),
      body: JSON.stringify(body),
    });
    return handle(res);
  },
  async getReports() {
    const res = await fetch(`${API}/reports`, { headers: await authHeaders() });
    return handle(res);
  },
  async deleteReport(id: string) {
    const res = await fetch(`${API}/reports/${id}`, {
      method: "DELETE",
      headers: await authHeaders(),
    });
    return handle(res);
  },
};

export type PriceItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  unit: string;
};

export type LoadProduct = { id: string; name: string; code: string };
export type LoadSheetItem = { product_id?: string; name: string; code: string; qty: number };
export type LoadSheet = {
  id: string;
  technician_name: string;
  load_date: string;
  destination: string;
  contract: string;
  contract_amount?: number | null;
  payment_type?: "contado" | "financiado" | null;
  items: LoadSheetItem[];
  notes: string;
  created_by_name: string;
  created_at: string;
};

export type TemplateField = {
  key: string;
  label: string;
  type: "text" | "number" | "textarea" | "date" | "checklist" | "checkbox" | "gasnogas";
  options?: string[];
  hint?: string;
  keyboard?: string;
  required?: boolean;
  photo?: boolean;
};

export type TemplateSection = { title: string; fields: TemplateField[] };
export type Template = {
  id: string;
  name: string;
  subtitle: string;
  category: string;
  image?: string;
  sections: TemplateSection[];
};

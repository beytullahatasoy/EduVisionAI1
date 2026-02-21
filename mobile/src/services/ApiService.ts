/**
 * EduVisionAI Backend API Service
 * Tüm backend API çağrıları için merkezi servis
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

//const BASE_URL = 'http://192.168.1.12:8000/api'; // eski Gateway URL
//const BASE_URL = 'http://192.168.0.90:8000/api';
//const BASE_URL = 'http://10.226.4.196:8000/api';
//const BASE_URL = 'http://10.10.14.58:8000/api';
const BASE_URL = "http://192.168.1.110:8000/api";

// Gatewaysiz mimari: servis bazlı base URL'ler
function deriveOrigin(urlStr: string): string {
  try {
    const u = new URL(urlStr);
    return `${u.protocol}//${u.hostname}`;
  } catch {
    return "";
  }
}

const ORIGIN = deriveOrigin(BASE_URL);
// ELB sabit IP/port kullanımı (env ile override etmeye gerek yoksa doğrudan sabitle)
const USER_BASE = "http://192.168.1.110:8001";
const LESSON_BASE = "http://192.168.1.110:8002";
const SCORE_BASE = "http://192.168.1.110:8003";
const ANIMAL_BASE = "http://192.168.1.110:8004";
const MEDIA_BASE = "http://192.168.1.110:8010";
const MODELARTS_BASE = "http://192.168.1.110:8011";

interface RegisterData {
  username: string;
  email: string;
  password: string;
  phone?: string;
  disability_type: string;
  profile_image?: string;
  speech_rate?: number;
}

interface LoginData {
  email?: string;
  phone?: string;
  password: string;
}

interface AuthResponse {
  access_token: string;
  token_type: string;
  user_id: string;
  username: string;
}

interface UserProfile {
  _id: string;
  username: string;
  email: string;
  phone?: string;
  disability_type: string;
  profile_image?: string;
  total_score: number;
  level: number;
  created_at: string;
}

interface ProgressData {
  user_id: string;
  category: string;
  items_completed: string[];
  score_earned: number;
  correct_answers: number;
  total_attempts: number;
  hints_used: number;
}

interface AnimalSound {
  id: number;
  name: string;
  tags: string[];
  duration: number;
  previewMp3: string;
  source?: string;
}
export type { AnimalSound };

class ApiService {
  private static instance: ApiService;
  private authToken: string | null = null;
  // Signed URL cache: objectKey -> { url, expiresAt }
  private mediaCache: Map<string, { url: string; expiresAt: number }> =
    new Map();

  private constructor() { }

  static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService();
    }
    return ApiService.instance;
  }

  // Token yönetimi
  async setAuthToken(token: string) {
    this.authToken = token;
    await AsyncStorage.setItem("auth_token", token);
  }

  async getAuthToken(): Promise<string | null> {
    if (!this.authToken) {
      this.authToken = await AsyncStorage.getItem("auth_token");
    }
    return this.authToken;
  }

  async clearAuthToken() {
    this.authToken = null;
    await AsyncStorage.removeItem("auth_token");
  }

  // ApiService class içinde
  async searchAnimalSounds(q: string, limit: number = 6) {
    const res = await this.makeRequestWithBase(
      ANIMAL_BASE,
      `/animal-sounds?q=${encodeURIComponent(q)}&limit=${limit}`,
      "GET",
    );
    return (res.items || []) as AnimalSound[];
  }

  // HTTP yardımcı fonksiyon
  private async makeRequest(
    endpoint: string,
    method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
    data?: any,
    requireAuth: boolean = false,
  ) {
    try {
      const url = `${USER_BASE}${endpoint}`;
      const headers: any = {
        "Content-Type": "application/json",
      };

      if (requireAuth) {
        const token = await this.getAuthToken();
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
      }

      const config: RequestInit = {
        method,
        headers,
      };

      if (data && method !== "GET") {
        config.body = JSON.stringify(data);
      }

      console.log(`🌐 API Request: ${method} ${url}`);

      const response = await fetch(url, config);
      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData.detail || `HTTP ${response.status}`);
      }

      console.log(`✅ API Response: ${method} ${url} - Success`);
      return responseData;
    } catch (error) {
      // console.error kaldırıldı - sadece console.log ile debug yapıyoruz
      console.log(`❌ API Error: ${method} ${endpoint}`, error);
      throw error;
    }
  }

  // Belirli bir base URL ile istek atmak için yardımcı
  private async makeRequestWithBase(
    baseUrl: string,
    endpoint: string,
    method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
    data?: any,
    requireAuth: boolean = false,
  ) {
    try {
      const url = `${baseUrl}${endpoint}`;
      const headers: any = {
        "Content-Type": "application/json",
      };

      if (requireAuth) {
        const token = await this.getAuthToken();
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
      }

      const config: RequestInit = {
        method,
        headers,
      };

      if (data && method !== "GET") {
        config.body = JSON.stringify(data);
      }

      console.log(`🌐 API Request: ${method} ${url}`);
      const response = await fetch(url, config);
      const responseData = await response.json();
      if (!response.ok) {
        throw new Error(responseData.detail || `HTTP ${response.status}`);
      }
      console.log(`✅ API Response: ${method} ${url} - Success`);
      return responseData;
    } catch (error) {
      console.log(`❌ API Error: ${method} ${endpoint}`, error);
      throw error;
    }
  }

  // 📖 Story API
  async generateStory(): Promise<{
    story: string;
    question: string;
    answer: string;
  }> {
    return await this.makeRequestWithBase(
      LESSON_BASE,
      "/stories/generate",
      "POST",
      null,
      false,
    );
  }

  // 🔐 Authentication API'leri
  async register(userData: RegisterData): Promise<AuthResponse> {
    return await this.makeRequestWithBase(
      USER_BASE,
      "/register",
      "POST",
      userData,
    );
  }

  async login(loginData: LoginData): Promise<AuthResponse> {
    return await this.makeRequestWithBase(
      USER_BASE,
      "/login",
      "POST",
      loginData,
    );
  }

  // 👤 User Profile API'leri
  async getUserProfile(userId: string): Promise<UserProfile> {
    return await this.makeRequestWithBase(
      USER_BASE,
      `/profile/${userId}`,
      "GET",
      null,
      true,
    );
  }

  // 📊 Progress API'leri
  async updateProgress(progressData: ProgressData): Promise<any> {
    return await this.makeRequestWithBase(
      LESSON_BASE,
      "/progress/update",
      "POST",
      progressData,
      true,
    );
  }

  async getUserProgress(userId: string): Promise<any> {
    return await this.makeRequestWithBase(
      LESSON_BASE,
      `/progress/${userId}`,
      "GET",
      null,
      true,
    );
  }

  // 👤 Profile API'leri
  async getProfile(userId: string): Promise<any> {
    return await this.makeRequestWithBase(
      USER_BASE,
      `/profile/${userId}`,
      "GET",
      null,
      true,
    );
  }

  async updateProfile(userId: string, profileData: any): Promise<any> {
    return await this.makeRequestWithBase(
      USER_BASE,
      `/profile/${userId}`,
      "PUT",
      profileData,
      true,
    );
  }

  async updatePassword(
    userId: string,
    passwordData: { current_password: string; new_password: string },
  ): Promise<any> {
    return await this.makeRequestWithBase(
      USER_BASE,
      `/profile/${userId}/password`,
      "PUT",
      passwordData,
      true,
    );
  }

  async updateSpeechRate(userId: string, speechRate: number): Promise<any> {
    return await this.makeRequestWithBase(
      USER_BASE,
      `/profile/${userId}/speech-rate`,
      "PUT",
      { speech_rate: speechRate },
      true,
    );
  }

  // 🏆 Scoring API'leri
  async addScore(
    userId: string,
    category: string,
    item: string,
    points: number,
  ): Promise<any> {
    return await this.makeRequestWithBase(
      SCORE_BASE,
      "/score",
      "POST",
      {
        user_id: userId,
        category: category,
        item: item,
        points: points,
        completed_at: new Date().toISOString(),
      },
      true,
    );
  }

  async getUserScores(userId: string): Promise<any> {
    return await this.makeRequestWithBase(
      SCORE_BASE,
      `/score/${userId}`,
      "GET",
      null,
      true,
    );
  }

  async getUserScoreSummary(userId: string): Promise<any> {
    return await this.makeRequestWithBase(
      SCORE_BASE,
      `/score/${userId}/summary`,
      "GET",
      null,
      true,
    );
  }

  async getUserCounts(userId: string): Promise<any> {
    return await this.makeRequestWithBase(
      SCORE_BASE,
      `/score/${userId}/summary`,
      "GET",
      null,
      true,
    );
  }

  async resetUserScores(userId: string): Promise<any> {
    return await this.makeRequestWithBase(
      SCORE_BASE,
      `/score/${userId}/reset`,
      "DELETE",
      null,
      true,
    );
  }

  // 🎥 Media Service - Signed URL
  async getSignedMediaUrl(
    objectKey: string,
    ttl: number = 600,
  ): Promise<string> {
    // Cache kontrolü
    const cached = this.mediaCache.get(objectKey);
    const now = Date.now();
    if (cached && cached.expiresAt - 5000 > now) {
      return cached.url;
    }
    const mediaBase = MEDIA_BASE + "/signed-url";

    const res = await fetch(
      `${mediaBase}?key=${encodeURIComponent(objectKey)}&ttl=${ttl}`,
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "signed url error");
    const url = data.url as string;
    const expiresIn = (data.expires_in as number) || ttl;
    this.mediaCache.set(objectKey, { url, expiresAt: now + expiresIn * 1000 });
    return url;
  }

  // Prefetch for multiple keys in parallel
  async prewarmSignedUrls(objectKeys: string[], ttl: number = 1800) {
    try {
      await Promise.all(
        objectKeys.map(async (k) => {
          try {
            await this.getSignedMediaUrl(k, ttl);
          } catch { }
        }),
      );
    } catch { }
  }

  // 🔍 Utility fonksiyonlar
  async isLoggedIn(): Promise<boolean> {
    const token = await this.getAuthToken();
    return token !== null;
  }

  async getCurrentUserId(): Promise<string | null> {
    // Token'dan user ID'yi çıkar (JWT decode etmek yerine AsyncStorage'da saklayalım)
    return await AsyncStorage.getItem("user_id");
  }

  async setCurrentUserId(userId: string) {
    await AsyncStorage.setItem("user_id", userId);
  }

  async logout() {
    await this.clearAuthToken();
    await AsyncStorage.removeItem("user_id");
  }

  // 🤖 ModelArts AI Detection
  async detectFromImage(imageUri: string): Promise<{ prediction: string }> {
    try {
      console.log("🔄 Starting image detection...");
      console.log("📱 Image URI:", imageUri);
      console.log("🌐 ModelArts URL:", `${MODELARTS_BASE}/infer`);

      const formData = new FormData();
      formData.append("file", {
        uri: imageUri,
        type: "image/jpeg",
        name: "image.jpg",
      } as any);

      console.log("📤 Sending request to ModelArts...");

      const response = await fetch(`${MODELARTS_BASE}/infer`, {
        method: "POST",
        body: formData,
        headers: {
          "Content-Type": "multipart/form-data",
        },
        //timeout: 30000, // 30 saniye timeout
      });

      console.log("📥 Response status:", response.status);
      console.log("📥 Response headers:", response.headers);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("❌ ModelArts error response:", errorText);
        throw new Error(
          `ModelArts detection failed: ${response.status} - ${errorText}`,
        );
      }

      const result = await response.json();
      console.log("✅ ModelArts success:", result);
      return result;
    } catch (error) {
      console.error("❌ ModelArts detection error:", error);

      // Network hatası için özel mesaj
      if (
        error instanceof Error &&
        error.message.includes("Network request failed")
      ) {
        throw new Error(
          "İnternet bağlantısı hatası. Lütfen bağlantınızı kontrol edin ve tekrar deneyin.",
        );
      }

      throw error;
    }
  }
}

export default ApiService.getInstance();
export type {
  RegisterData,
  LoginData,
  AuthResponse,
  UserProfile,
  ProgressData,
};

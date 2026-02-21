import ApiService from "./ApiService";

// Metro bundler loglarında görülen IP: 192.168.3.202
// Local backend portu: 8002
const LOCAL_LESSON_SERVICE_URL = "http://192.168.1.110:8002";

export interface Story {
  story: string;
  question: string;
  answer: string;
}

class StoryService {
  private static instance: StoryService;

  private constructor() { }

  static getInstance(): StoryService {
    if (!StoryService.instance) {
      StoryService.instance = new StoryService();
    }
    return StoryService.instance;
  }

  /**
   * DeepSeek LLM kullanarak hikaye oluşturur.
   * Backend endpoint: POST /stories/generate
   */
  async generateStory(): Promise<Story> {
    try {
      console.log(
        "📖 Generating story from:",
        `${LOCAL_LESSON_SERVICE_URL}/stories/generate`,
      );

      const response = await fetch(
        `${LOCAL_LESSON_SERVICE_URL}/stories/generate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `Story generation failed: ${response.status} - ${errorText}`,
        );
      }

      const data = await response.json();
      console.log("✅ Story generated:", data);
      return data;
    } catch (error) {
      console.error("❌ StoryService Error:", error);
      throw error;
    }
  }
}

export default StoryService.getInstance();

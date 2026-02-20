import httpx
import json
import random

# DeepSeek Configuration
DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY", "CcbRY-OG3iLi569ybZAIRscxj8pkfED6MflBbYY5pZt-tx_qFIqhadVXJ_-IAFInEAb1Q7R0vn0Kso8AVWOw2A")
DEEPSEEK_API_URL = "https://api-ap-southeast-1.modelarts-maas.com/v1/chat/completions"
DEEPSEEK_MODEL: str = "DeepSeek-v3.1"

class StoryResponse(BaseModel):
    story: str
    question: str
    answer: str  # Single braille character (e.g., "A", "b", "c")

@app.post("/stories/generate", response_model=StoryResponse)
async def generate_story():
    """Has DeepSeek generate a short story for visually impaired children"""
    
    prompt = """
    Sen görme engelli çocuklar için eğitim materyali hazırlayan bir asistansın.
    Görevin: Çok kısa (maksimum 3 cümle) ve anlaşılır bir hikaye oluşturmak.
    Hikayenin sonunda tek bir harf veya karakter cevabı olan basit bir soru sor.
    
    Çıktın SADECE şu JSON formatında olmalı, başka hiçbir metin ekleme:
    {
        "story": "Hikaye metni buraya",
        "question": "Soru metni buraya",
        "answer": "Tek karakterlik cevap (Örn: A)"
    }
    
    Örnek:
    {
        "story": "Ayşe ormanda yürüyordu. Birden ağaçta kırmızı bir elma gördü. Elma çok lezzetli görünüyordu.",
        "question": "Hikayede Ayşe ne gördü? (Baş harfi)",
        "answer": "E"
    }
    
    Lütfen her seferinde farklı, yaratıcı ve pozitif bir hikaye oluştur.
    """

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                DEEPSEEK_API_URL,
                headers={
                    "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "deepseek-chat",
                    "messages": [
                        {"role": "system", "content": "Sen çocuk hikayeleri yazan yardımcı bir asistansın."},
                        {"role": "user", "content": prompt}
                    ],
                    "temperature": 0.7
                }
            )
            
            if response.status_code != 200:
                print(f"DeepSeek Error: {response.text}")
                raise HTTPException(status_code=500, detail="Story generation failed")
                
            data = response.json()
            content = data["choices"][0]["message"]["content"]
            
            # Remove markdown code blocks if present
            content = content.replace("```json", "").replace("```", "").strip()
            
            story_data = json.loads(content)
            
            # Ensure answer is single character and uppercase for braille matching
            story_data["answer"] = story_data["answer"][0].upper()
            
            return story_data
            
    except Exception as e:
        print(f"Story Generation Error: {e}")
        # Fallback story in case of error
        return {
            "story": "Bir gün küçük bir kedi bahçede oynuyordu. Aniden yağmur yağmaya başladı. Kedi hemen eve koştu.",
            "question": "Kedi nereye koştu? (Baş harfi)",
            "answer": "E"
        }

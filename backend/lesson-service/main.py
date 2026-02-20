from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime
from typing import List, Optional
import os

app = FastAPI(title="Lesson Service", version="1.0.0")

# MongoDB connection - Atlas kullanımı için güncellendi
MONGODB_URL = os.getenv("MONGODB_URL")
client = AsyncIOMotorClient(MONGODB_URL, tlsAllowInvalidCertificates=True)
db = client.eduvisionai  # Database adı

# Health check endpoint
@app.get("/health")
async def health_check():
    """Servis sağlık kontrolü"""
    try:
        # MongoDB bağlantısını test et
        await client.admin.command('ping')
        return {"status": "healthy", "service": "lesson-service", "database": "connected"}
    except Exception as e:
        return {"status": "unhealthy", "service": "lesson-service", "database": "disconnected", "error": str(e)}

# Models
class ProgressUpdate(BaseModel):
    user_id: str
    category: str  # "braille_alphabet", "braille_numbers", "dot_tutorial"
    items_completed: List[str]  # ["A", "B", "C"] veya ["1", "2", "3"]
    score_earned: int
    session_time: int  # dakika cinsinden
    accuracy: float  # 0.0 - 1.0 arası
    hints_used: int

class LearningSession(BaseModel):
    user_id: str
    category: str
    start_time: datetime
    end_time: Optional[datetime] = None
    items_studied: List[str]
    correct_answers: int
    total_attempts: int
    hints_used: int

# Routes
@app.post("/progress/update")
async def update_progress(progress_data: ProgressUpdate):
    """Kullanıcının öğrenme ilerlemesini güncelle"""
    
    # Mevcut progress'i bul veya oluştur
    existing_progress = await db.user_progress.find_one({
        "user_id": progress_data.user_id,
        "category": progress_data.category
    })
    
    if existing_progress:
        # Mevcut progress'i güncelle
        new_completed = list(set(existing_progress.get("completed_items", []) + progress_data.items_completed))
        new_total_score = existing_progress.get("total_score", 0) + progress_data.score_earned
        new_session_count = existing_progress.get("session_count", 0) + 1
        
        await db.user_progress.update_one(
            {"user_id": progress_data.user_id, "category": progress_data.category},
            {
                "$set": {
                    "completed_items": new_completed,
                    "total_score": new_total_score,
                    "last_activity": datetime.utcnow(),
                    "session_count": new_session_count,
                    "total_time_minutes": existing_progress.get("total_time_minutes", 0) + progress_data.session_time,
                    "average_accuracy": (existing_progress.get("average_accuracy", 0) + progress_data.accuracy) / 2
                }
            }
        )
    else:
        # Yeni progress oluştur
        progress_doc = {
            "user_id": progress_data.user_id,
            "category": progress_data.category,
            "completed_items": progress_data.items_completed,
            "total_score": progress_data.score_earned,
            "session_count": 1,
            "total_time_minutes": progress_data.session_time,
            "average_accuracy": progress_data.accuracy,
            "created_at": datetime.utcnow(),
            "last_activity": datetime.utcnow()
        }
        await db.user_progress.insert_one(progress_doc)
    
    # User tablosundaki toplam skoru güncelle (ObjectId formatını düzelt)
    from bson import ObjectId
    try:
        user_object_id = ObjectId(progress_data.user_id)
        await db.users.update_one(
            {"_id": user_object_id},
            {"$inc": {"total_score": progress_data.score_earned}}
        )
    except:
        # User update başarısız olsa da progress güncellemesi devam etsin
        pass
    
    # Streak hesapla (basit versiyon - günlük aktivite)
    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)  # datetime olarak tut
    last_activity = await db.daily_activity.find_one({
        "user_id": progress_data.user_id,
        "date": today
    })
    
    if not last_activity:
        await db.daily_activity.insert_one({
            "user_id": progress_data.user_id,
            "date": today,
            "activities": [progress_data.category],
            "total_score": progress_data.score_earned
        })
        
        # Streak güncelle (basit mantık)
        await update_user_streak(progress_data.user_id)
    
    return {"message": "Progress updated successfully", "score_earned": progress_data.score_earned}

@app.get("/progress/{user_id}")
async def get_user_progress(user_id: str):
    """Kullanıcının tüm ilerlemesini getir"""
    
    # Tüm kategorilerdeki progress
    progress_list = await db.user_progress.find({"user_id": user_id}).to_list(100)
    
    # Kullanıcı bilgileri (ObjectId formatını düzelt)
    from bson import ObjectId
    try:
        user_object_id = ObjectId(user_id)
        user = await db.users.find_one({"_id": user_object_id})
    except:
        user = None
    
    # Son 7 günlük aktivite
    recent_activities = await db.daily_activity.find(
        {"user_id": user_id}
    ).sort("date", -1).limit(7).to_list(7)
    
    # ObjectId'leri string'e çevir
    def convert_objectid(obj):
        if isinstance(obj, list):
            return [convert_objectid(item) for item in obj]
        elif isinstance(obj, dict):
            new_dict = {}
            for key, value in obj.items():
                if key == "_id":
                    new_dict[key] = str(value)
                else:
                    new_dict[key] = convert_objectid(value)
            return new_dict
        else:
            return obj
    
    return {
        "user_info": {
            "total_score": user.get("total_score", 0) if user else 0,
            "level": user.get("level", 1) if user else 1,
            "current_streak": user.get("current_streak", 0) if user else 0
        },
        "progress_by_category": convert_objectid(progress_list),
        "recent_activities": convert_objectid(recent_activities)
    }

@app.get("/progress/{user_id}/{category}")
async def get_category_progress(user_id: str, category: str):
    """Belirli kategori için detaylı progress"""
    
    progress = await db.user_progress.find_one({
        "user_id": user_id,
        "category": category
    })
    
    if not progress:
        return {
            "category": category,
            "completed_items": [],
            "total_score": 0,
            "session_count": 0,
            "total_time_minutes": 0,
            "average_accuracy": 0.0
        }
    
    # ObjectId'leri string'e çevir
    def convert_objectid(obj):
        if isinstance(obj, dict):
            new_dict = {}
            for key, value in obj.items():
                if key == "_id":
                    new_dict[key] = str(value)
                else:
                    new_dict[key] = value
            return new_dict
        else:
            return obj
    
    return convert_objectid(progress)

@app.post("/session/start")
async def start_learning_session(session_data: LearningSession):
    """Öğrenme oturumu başlat"""
    
    session_doc = {
        "user_id": session_data.user_id,
        "category": session_data.category,
        "start_time": datetime.utcnow(),
        "items_studied": [],
        "correct_answers": 0,
        "total_attempts": 0,
        "hints_used": 0,
        "is_active": True
    }
    
    result = await db.learning_sessions.insert_one(session_doc)
    return {"session_id": str(result.inserted_id)}

@app.put("/session/{session_id}/end")
async def end_learning_session(session_id: str, final_stats: dict):
    """Öğrenme oturumunu bitir"""
    
    from bson import ObjectId
    try:
        session_object_id = ObjectId(session_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid session ID format")

    await db.learning_sessions.update_one(
        {"_id": session_object_id},
        {
            "$set": {
                "end_time": datetime.utcnow(),
                "items_studied": final_stats.get("items_studied", []),
                "correct_answers": final_stats.get("correct_answers", 0),
                "total_attempts": final_stats.get("total_attempts", 0),
                "hints_used": final_stats.get("hints_used", 0),
                "is_active": False
            }
        }
    )
    
    return {"message": "Session ended successfully"}

async def update_user_streak(user_id: str):
    """Kullanıcının streak'ini güncelle (basit versiyon)"""
    
    # Son 2 günlük aktiviteyi kontrol et
    from datetime import timedelta
    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    yesterday = today - timedelta(days=1)
    
    yesterday_activity = await db.daily_activity.find_one({
        "user_id": user_id,
        "date": yesterday
    })
    
    from bson import ObjectId
    user_object_id = None
    try:
        user_object_id = ObjectId(user_id)
    except:
        pass  # Geçersiz id ise users koleksiyon güncellemesini atla

    if yesterday_activity:
        # Streak devam ediyor
        if user_object_id:
            await db.users.update_one(
                {"_id": user_object_id},
                {"$inc": {"current_streak": 1}}
            )
    else:
        # Streak baştan başlıyor
        if user_object_id:
            await db.users.update_one(
                {"_id": user_object_id},
                {"$set": {"current_streak": 1}}
            )

# --- Gateway kaldırıldıktan sonra geriye uyum için alias rotalar ---
@app.post("/api/progress/update")
async def api_update_progress(progress_data: ProgressUpdate):
    return await update_progress(progress_data)

@app.get("/api/progress/{user_id}")
async def api_get_user_progress(user_id: str):
    return await get_user_progress(user_id)

@app.get("/api/progress/{user_id}/{category}")
async def api_get_category_progress(user_id: str, category: str):
    return await get_category_progress(user_id, category)

@app.post("/api/session/start")
async def api_start_learning_session(session_data: LearningSession):
    return await start_learning_session(session_data)

@app.put("/api/session/{session_id}/end")
async def api_end_learning_session(session_id: str, final_stats: dict):
    return await end_learning_session(session_id, final_stats)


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
    You are an assistant preparing educational material for visually impaired children.
    Your task: Create a very short (maximum 3 sentences) and clear story.
    At the end of the story, ask a simple question with a single letter or character answer.
    
    Your output must be ONLY in the following JSON format, do not add any other text:
    {
        "story": "Story text here",
        "question": "Question text here",
        "answer": "Single character answer (e.g., A)"
    }
    
    Example:
    {
        "story": "Alice was walking in the forest. Suddenly she saw a red apple on the tree. The apple looked very delicious.",
        "question": "What did Alice see in the story? (First letter)",
        "answer": "A"
    }
    
    Please create a different, creative, and positive story every time.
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
                    "model": DEEPSEEK_MODEL,
                    "messages": [
                        {"role": "system", "content": "Sen çocuk hikayeleri yazan yardımcı bir asistansın."},
                        {"role": "user", "content": prompt}
                    ],
                    "temperature": 0.7
                }
            )
            
            if response.status_code != 200:
                print(f"DeepSeek Error: {response.text}")
                # Hata durumunda fallback
                raise Exception(f"API Error: {response.status_code}")
                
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
        # Fallback stories pool
        fallback_stories = [
            {
                "story": "One day a small cat was playing in the garden. Suddenly it started to rain. The cat ran home immediately.",
                "question": "Where did the cat run? (First letter)",
                "answer": "H"
            },
            {
                "story": "Ahmed woke up early in the morning. His mother made him hot milk. He drank the milk and went to school.",
                "question": "What did Ahmed drink? (First letter)",
                "answer": "M"
            },
            {
                "story": "Ayse had a blue balloon. The wind blew and the balloon flew away. Ayse could not catch the balloon.",
                "question": "What flew away? (First letter)",
                "answer": "B"
            },
            {
                "story": "Mehmet went to the park with his grandfather. They saw ducks there. They threw bread to the ducks.",
                "question": "What did they throw to the birds? (First letter)",
                "answer": "B"
            },
            {
                "story": "Zeynep planted a flower in the garden. She watered it every day. The flower grew and bloomed red.",
                "question": "What did Zeynep plant? (First letter)",
                "answer": "F"
            },
            {
                "story": "Ali loved playing ball. One day his ball got stuck in a tree. His father saved the ball.",
                "question": "Where did the ball get stuck? (First letter)",
                "answer": "T"
            },
            {
                "story": "Elif had a sweet dog. The dog's name was Buddy. Buddy would catch the ball in the air.",
                "question": "What was the dog's name? (First letter)",
                "answer": "B"
            },
            {
                "story": "There was a large ship by the sea. The ship slowly left the port. It went far away.",
                "question": "What left the port? (First letter)",
                "answer": "S"
            },
            {
                "story": "Omer bought an apple from the grocer. He washed the apple when he got home. He shared it with his brother.",
                "question": "What did Omer buy? (First letter)",
                "answer": "A"
            },
            {
                "story": "Selin was painting. She painted the sun yellow. She painted the sky blue.",
                "question": "What did Selin paint yellow? (First letter)",
                "answer": "S"
            }
        ]
        return random.choice(fallback_stories)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)


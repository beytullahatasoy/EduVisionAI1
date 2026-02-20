from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime
import os

app = FastAPI(title="Scoring Service", version="1.0.0")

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
        return {"status": "healthy", "service": "scoring-service", "database": "connected"}
    except Exception as e:
        return {"status": "unhealthy", "service": "scoring-service", "database": "disconnected", "error": str(e)}

# Test endpoint
@app.get("/test-connection")
async def test_connection():
    """MongoDB bağlantısını detaylı test et"""
    try:
        # Ping test
        ping_result = await client.admin.command('ping')
        print(f"✅ Ping successful: {ping_result}")
        
        # Database listesi
        db_list = await client.list_database_names()
        print(f"✅ Available databases: {db_list}")
        
        # Collection listesi
        collections = await db.list_collection_names()
        print(f"✅ Available collections in eduvisionai: {collections}")
        
        # Users collection test
        user_count = await db.users.count_documents({})
        print(f"✅ Users count: {user_count}")
        
        return {
            "status": "success",
            "ping": ping_result,
            "databases": db_list,
            "collections": collections,
            "user_count": user_count
        }
    except Exception as e:
        print(f"❌ Connection test failed: {e}")
        import traceback
        traceback.print_exc()
        return {"status": "error", "error": str(e)}

# Models
class ScoreData(BaseModel):
    user_id: str
    category: str  # "alphabet" or "numbers"
    item: str  # "A", "B", "1", "2", etc.
    points: int
    completed_at: datetime

class ScoreUpdate(BaseModel):
    category: str
    item: str
    points: int

class UserScoreData(BaseModel):
    user_id: str
    alphabet_scores: dict = {}  # {"A": 10, "B": 10, ...}
    numbers_scores: dict = {}   # {"1": 10, "2": 10, ...}
    hearing_alphabet_scores: dict = {}  # {"A": 10, "B": 10, ...} - İşitme engelliler için
    hearing_numbers_scores: dict = {}  # {"0": 10, "1": 10, ...} - İşitme engelliler sayılar için
    alphabet_counts: dict = {}  # {"A": 3, "B": 2, ...} - kaç kez çalışıldı
    numbers_counts: dict = {}   # {"1": 2, "2": 4, ...} - kaç kez çalışıldı
    hearing_alphabet_counts: dict = {}  # {"A": 3, "B": 2, ...} - İşitme engelliler için
    hearing_numbers_counts: dict = {}  # {"0": 3, "1": 2, ...} - İşitme engelliler sayılar için
    total_score: int = 0
    current_level: int = 1  # Mevcut seviye
    current_streak: int = 0  # Günlük seri
    last_activity_date: str = None  # Son aktivite tarihi (YYYY-MM-DD)
    last_updated: datetime

class UserScoreSummary(BaseModel):
    user_id: str
    total_score: int
    alphabet_score: int
    numbers_score: int
    hearing_alphabet_score: int  # İşitme engelliler alfabe puanı
    hearing_numbers_score: int  # İşitme engelliler sayı puanı
    alphabet_count: int  # Toplam alfabe çalışma sayısı
    numbers_count: int   # Toplam sayı çalışma sayısı
    hearing_alphabet_count: int  # İşitme engelliler alfabe çalışma sayısı
    hearing_numbers_count: int  # İşitme engelliler sayı çalışma sayısı
    current_level: int   # Mevcut seviye
    next_level_score: int  # Sonraki seviye için gereken puan
    current_streak: int  # Günlük seri
    last_updated: datetime

# Seviye sistemi - 10 seviye
LEVEL_REQUIREMENTS = {
    1: 0,      # Başlangıç
    2: 100,    # 100 puan
    3: 200,    # 200 puan
    4: 300,    # 300 puan
    5: 500,    # 500 puan
    6: 750,    # 750 puan
    7: 1000,   # 1000 puan
    8: 1500,   # 1500 puan
    9: 2000,   # 2000 puan
    10: 3000   # 3000 puan (max seviye)
}

def calculate_level(total_score: int) -> int:
    """Toplam puana göre seviye hesapla"""
    for level in sorted(LEVEL_REQUIREMENTS.keys(), reverse=True):
        if total_score >= LEVEL_REQUIREMENTS[level]:
            return level
    return 1

def get_next_level_score(current_level: int) -> int:
    """Sonraki seviye için gereken puanı hesapla"""
    if current_level >= 10:
        return LEVEL_REQUIREMENTS[10]  # Max seviye
    return LEVEL_REQUIREMENTS[current_level + 1]

def calculate_streak(last_activity_date: str, current_streak: int) -> int:
    """Seri hesapla - 24 saat içinde aktivite varsa artır, yoksa sıfırla"""
    if not last_activity_date:
        return 1  # İlk aktivite
    
    from datetime import datetime, timedelta
    today = datetime.now().strftime('%Y-%m-%d')
    yesterday = (datetime.now() - timedelta(days=1)).strftime('%Y-%m-%d')
    
    if last_activity_date == today:
        # Bugün zaten aktivite var, seriyi koru
        return current_streak
    elif last_activity_date == yesterday:
        # Dün aktivite vardı, seriyi artır
        return current_streak + 1
    else:
        # 24 saatten fazla geçmiş, seriyi sıfırla
        return 1

# Helper function to convert ObjectId to string
def convert_objectid(obj):
    if isinstance(obj, dict):
        for key, value in obj.items():
            if key == "_id":
                obj[key] = str(value)
            elif isinstance(value, dict):
                convert_objectid(value)
            elif isinstance(value, list):
                for item in value:
                    if isinstance(item, dict):
                        convert_objectid(item)
    return obj

@app.post("/score/")
async def add_score(score_data: ScoreData):
    """Kullanıcıya puan ekle - Kullanıcı bazlı tek document"""
    try:
        from bson import ObjectId
        
        # User ID'yi ObjectId'ye çevir
        try:
            user_object_id = ObjectId(score_data.user_id)
        except:
            raise HTTPException(status_code=400, detail="Invalid user ID format")
        
        # Kullanıcının var olup olmadığını kontrol et
        user = await db.users.find_one({"_id": user_object_id})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Kullanıcının mevcut puanlarını getir veya oluştur
        existing_user_score = await db.user_scores.find_one({"user_id": score_data.user_id})
        
        if existing_user_score:
            # Seri hesapla
            today = datetime.now().strftime('%Y-%m-%d')
            last_activity = existing_user_score.get("last_activity_date")
            current_streak = existing_user_score.get("current_streak", 0)
            new_streak = calculate_streak(last_activity, current_streak)
            
            # Mevcut puanları güncelle
            if score_data.category == "alphabet":
                current_points = existing_user_score.get("alphabet_scores", {}).get(score_data.item, 0)
                current_count = existing_user_score.get("alphabet_counts", {}).get(score_data.item, 0)
                new_points = current_points + score_data.points
                new_count = current_count + 1
                await db.user_scores.update_one(
                    {"user_id": score_data.user_id},
                    {
                        "$set": {
                            f"alphabet_scores.{score_data.item}": new_points,
                            f"alphabet_counts.{score_data.item}": new_count,
                            "current_streak": new_streak,
                            "last_activity_date": today,
                            "last_updated": datetime.utcnow()
                        }
                    }
                )
            elif score_data.category == "hearing_alphabet":
                current_points = existing_user_score.get("hearing_alphabet_scores", {}).get(score_data.item, 0)
                current_count = existing_user_score.get("hearing_alphabet_counts", {}).get(score_data.item, 0)
                new_points = current_points + score_data.points
                new_count = current_count + 1
                await db.user_scores.update_one(
                    {"user_id": score_data.user_id},
                    {
                        "$set": {
                            f"hearing_alphabet_scores.{score_data.item}": new_points,
                            f"hearing_alphabet_counts.{score_data.item}": new_count,
                            "current_streak": new_streak,
                            "last_activity_date": today,
                            "last_updated": datetime.utcnow()
                        }
                    }
                )
            elif score_data.category == "hearing_numbers":
                current_points = existing_user_score.get("hearing_numbers_scores", {}).get(score_data.item, 0)
                current_count = existing_user_score.get("hearing_numbers_counts", {}).get(score_data.item, 0)
                new_points = current_points + score_data.points
                new_count = current_count + 1
                await db.user_scores.update_one(
                    {"user_id": score_data.user_id},
                    {
                        "$set": {
                            f"hearing_numbers_scores.{score_data.item}": new_points,
                            f"hearing_numbers_counts.{score_data.item}": new_count,
                            "current_streak": new_streak,
                            "last_activity_date": today,
                            "last_updated": datetime.utcnow()
                        }
                    }
                )
            elif score_data.category == "numbers":
                current_points = existing_user_score.get("numbers_scores", {}).get(score_data.item, 0)
                current_count = existing_user_score.get("numbers_counts", {}).get(score_data.item, 0)
                new_points = current_points + score_data.points
                new_count = current_count + 1
                await db.user_scores.update_one(
                    {"user_id": score_data.user_id},
                    {
                        "$set": {
                            f"numbers_scores.{score_data.item}": new_points,
                            f"numbers_counts.{score_data.item}": new_count,
                            "current_streak": new_streak,
                            "last_activity_date": today,
                            "last_updated": datetime.utcnow()
                        }
                    }
                )
        else:
            # Yeni kullanıcı puanı oluştur
            today = datetime.now().strftime('%Y-%m-%d')
            user_score_doc = {
                "user_id": score_data.user_id,
                "alphabet_scores": {},
                "numbers_scores": {},
                "hearing_alphabet_scores": {},
                "hearing_numbers_scores": {},
                "alphabet_counts": {},
                "numbers_counts": {},
                "hearing_alphabet_counts": {},
                "hearing_numbers_counts": {},
                "total_score": 0,
                "current_streak": 1,  # İlk aktivite
                "last_activity_date": today,
                "created_at": datetime.utcnow(),
                "last_updated": datetime.utcnow()
            }
            
            if score_data.category == "alphabet":
                user_score_doc["alphabet_scores"][score_data.item] = score_data.points
                user_score_doc["alphabet_counts"][score_data.item] = 1
            elif score_data.category == "hearing_alphabet":
                user_score_doc["hearing_alphabet_scores"][score_data.item] = score_data.points
                user_score_doc["hearing_alphabet_counts"][score_data.item] = 1
            elif score_data.category == "hearing_numbers":
                user_score_doc["hearing_numbers_scores"][score_data.item] = score_data.points
                user_score_doc["hearing_numbers_counts"][score_data.item] = 1
            elif score_data.category == "numbers":
                user_score_doc["numbers_scores"][score_data.item] = score_data.points
                user_score_doc["numbers_counts"][score_data.item] = 1
            
            await db.user_scores.insert_one(user_score_doc)
        
        # Toplam puanı hesapla ve güncelle
        await update_user_total_score(score_data.user_id)
        
        print(f"✅ Score added: {score_data.user_id} - {score_data.category}:{score_data.item} = +{score_data.points} points")
        
        return {
            "message": "Score added successfully",
            "points": score_data.points,
            "category": score_data.category,
            "item": score_data.item
        }
        
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        print(f"❌ Add score error: {e}")
        print(f"❌ Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")

@app.get("/score/{user_id}")
async def get_user_scores(user_id: str):
    """Kullanıcının tüm puanlarını getir"""
    try:
        from bson import ObjectId
        
        # User ID'yi ObjectId'ye çevir
        try:
            user_object_id = ObjectId(user_id)
        except:
            raise HTTPException(status_code=400, detail="Invalid user ID format")
        
        # Kullanıcının var olup olmadığını kontrol et
        user = await db.users.find_one({"_id": user_object_id})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Kullanıcının puanlarını getir
        user_score = await db.user_scores.find_one({"user_id": user_id})
        
        if not user_score:
            # Kullanıcının hiç puanı yok
            return {
                "user_id": user_id,
                "total_score": 0,
                "alphabet_score": 0,
                "numbers_score": 0,
                "alphabet_scores": {},
                "numbers_scores": {},
                "last_updated": None
            }
        
        # ObjectId'leri string'e çevir
        user_score = convert_objectid(user_score)
        
        # Toplam puanları hesapla
        alphabet_scores = user_score.get("alphabet_scores", {})
        numbers_scores = user_score.get("numbers_scores", {})
        hearing_alphabet_scores = user_score.get("hearing_alphabet_scores", {})
        hearing_numbers_scores = user_score.get("hearing_numbers_scores", {})
        
        alphabet_total = sum(alphabet_scores.values())
        numbers_total = sum(numbers_scores.values())
        hearing_alphabet_total = sum(hearing_alphabet_scores.values())
        hearing_numbers_total = sum(hearing_numbers_scores.values())
        total_score = alphabet_total + numbers_total + hearing_alphabet_total + hearing_numbers_total
        
        return {
            "user_id": user_id,
            "total_score": total_score,
            "alphabet_score": alphabet_total,
            "numbers_score": numbers_total,
            "hearing_alphabet_score": hearing_alphabet_total,
            "hearing_numbers_score": hearing_numbers_total,
            "alphabet_scores": alphabet_scores,
            "numbers_scores": numbers_scores,
            "hearing_alphabet_scores": hearing_alphabet_scores,
            "hearing_numbers_scores": hearing_numbers_scores,
            "last_updated": user_score.get("last_updated")
        }
        
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        print(f"❌ Get scores error: {e}")
        print(f"❌ Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")

@app.get("/score/{user_id}/summary")
async def get_user_score_summary(user_id: str):
    """Kullanıcının puan özetini getir"""
    try:
        from bson import ObjectId
        
        # User ID'yi ObjectId'ye çevir
        try:
            user_object_id = ObjectId(user_id)
        except:
            raise HTTPException(status_code=400, detail="Invalid user ID format")
        
        # Kullanıcının var olup olmadığını kontrol et
        user = await db.users.find_one({"_id": user_object_id})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Kullanıcının puanlarını getir
        user_score = await db.user_scores.find_one({"user_id": user_id})
        
        if not user_score:
            return {
                "user_id": user_id,
                "total_score": 0,
                "alphabet_score": 0,
                "numbers_score": 0,
                "alphabet_count": 0,
                "numbers_count": 0,
                "current_level": 1,
                "next_level_score": 100,
                "current_streak": 0,
                "total_items_completed": 0,
                "alphabet_items_completed": 0,
                "numbers_items_completed": 0,
                "last_updated": None
            }
        
        # Toplam puanları hesapla
        alphabet_scores = user_score.get("alphabet_scores", {})
        numbers_scores = user_score.get("numbers_scores", {})
        hearing_alphabet_scores = user_score.get("hearing_alphabet_scores", {})
        hearing_numbers_scores = user_score.get("hearing_numbers_scores", {})
        alphabet_counts = user_score.get("alphabet_counts", {})
        numbers_counts = user_score.get("numbers_counts", {})
        hearing_alphabet_counts = user_score.get("hearing_alphabet_counts", {})
        hearing_numbers_counts = user_score.get("hearing_numbers_counts", {})
        
        alphabet_total = sum(alphabet_scores.values())
        numbers_total = sum(numbers_scores.values())
        hearing_alphabet_total = sum(hearing_alphabet_scores.values())
        hearing_numbers_total = sum(hearing_numbers_scores.values())
        total_score = alphabet_total + numbers_total + hearing_alphabet_total + hearing_numbers_total
        
        # Toplam çalışma sayılarını hesapla
        alphabet_count = sum(alphabet_counts.values())
        numbers_count = sum(numbers_counts.values())
        hearing_alphabet_count = sum(hearing_alphabet_counts.values())
        hearing_numbers_count = sum(hearing_numbers_counts.values())
        
        # Mevcut seviye ve sonraki seviye bilgilerini hesapla
        current_level = user_score.get("current_level", 1)
        next_level_score = get_next_level_score(current_level)
        current_streak = user_score.get("current_streak", 0)
        
        return {
            "user_id": user_id,
            "total_score": total_score,
            "alphabet_score": alphabet_total,
            "numbers_score": numbers_total,
            "hearing_alphabet_score": hearing_alphabet_total,
            "hearing_numbers_score": hearing_numbers_total,
            "alphabet_count": alphabet_count,
            "numbers_count": numbers_count,
            "hearing_alphabet_count": hearing_alphabet_count,
            "hearing_numbers_count": hearing_numbers_count,
            "current_level": current_level,
            "next_level_score": next_level_score,
            "current_streak": current_streak,
            "total_items_completed": len(alphabet_scores) + len(numbers_scores) + len(hearing_alphabet_scores) + len(hearing_numbers_scores),
            "alphabet_items_completed": len(alphabet_scores),
            "numbers_items_completed": len(numbers_scores),
            "hearing_alphabet_items_completed": len(hearing_alphabet_scores),
            "hearing_numbers_items_completed": len(hearing_numbers_scores),
            "last_updated": user_score.get("last_updated")
        }
        
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        print(f"❌ Get score summary error: {e}")
        print(f"❌ Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")

async def update_user_total_score(user_id: str):
    """Kullanıcının toplam puanını ve seviyesini güncelle"""
    try:
        from bson import ObjectId
        
        # Kullanıcının puanlarını getir
        user_score = await db.user_scores.find_one({"user_id": user_id})
        
        if user_score:
            # Toplam puanı hesapla
            alphabet_scores = user_score.get("alphabet_scores", {})
            numbers_scores = user_score.get("numbers_scores", {})
            hearing_alphabet_scores = user_score.get("hearing_alphabet_scores", {})
            hearing_numbers_scores = user_score.get("hearing_numbers_scores", {})
            total_score = sum(alphabet_scores.values()) + sum(numbers_scores.values()) + sum(hearing_alphabet_scores.values()) + sum(hearing_numbers_scores.values())
            
            # Yeni seviyeyi hesapla
            new_level = calculate_level(total_score)
            current_level = user_score.get("current_level", 1)
            
            # Seviye değişti mi kontrol et
            level_up = new_level > current_level
            
            # User collection'da toplam puanı ve seviyeyi güncelle
            await db.users.update_one(
                {"_id": ObjectId(user_id)},
                {"$set": {
                    "total_score": total_score, 
                    "current_level": new_level,
                    "updated_at": datetime.utcnow()
                }}
            )
            
            # user_scores collection'da da toplam puanı ve seviyeyi güncelle
            await db.user_scores.update_one(
                {"user_id": user_id},
                {"$set": {
                    "total_score": total_score, 
                    "current_level": new_level,
                    "last_updated": datetime.utcnow()
                }}
            )
            
            if level_up:
                print(f"🎉 LEVEL UP! User {user_id} reached level {new_level} with {total_score} points!")
            else:
                print(f"✅ User total score updated: {user_id} = {total_score} points (Level {new_level})")
        else:
            print(f"⚠️ No user score found for {user_id}")
        
    except Exception as e:
        print(f"❌ Update user total score error: {e}")

@app.delete("/score/{user_id}/reset")
async def reset_user_scores(user_id: str):
    """Kullanıcının tüm puanlarını sıfırla"""
    try:
        from bson import ObjectId
        
        # User ID'yi ObjectId'ye çevir
        try:
            user_object_id = ObjectId(user_id)
        except:
            raise HTTPException(status_code=400, detail="Invalid user ID format")
        
        # Kullanıcının var olup olmadığını kontrol et
        user = await db.users.find_one({"_id": user_object_id})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Kullanıcının puanlarını sıfırla
        await db.user_scores.update_one(
            {"user_id": user_id},
            {"$set": {
                "alphabet_scores": {},
                "numbers_scores": {},
                "hearing_alphabet_scores": {},
                "hearing_numbers_scores": {},
                "alphabet_counts": {},
                "numbers_counts": {},
                "hearing_alphabet_counts": {},
                "hearing_numbers_counts": {},
                "total_score": 0,
                "last_updated": datetime.utcnow()
            }},
            upsert=True
        )
        
        # User collection'da toplam puanı sıfırla
        await db.users.update_one(
            {"_id": user_object_id},
            {"$set": {"total_score": 0, "updated_at": datetime.utcnow()}}
        )
        
        print(f"✅ User scores reset: {user_id}")
        
        return {
            "message": "Scores reset successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        print(f"❌ Reset scores error: {e}")
        print(f"❌ Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8003)

# --- Gateway kaldırıldıktan sonra geriye uyum için alias rotalar ---
@app.post("/api/score")
async def api_add_score(score_data: ScoreData):
    return await add_score(score_data)

@app.get("/api/score/{user_id}")
async def api_get_user_scores(user_id: str):
    return await get_user_scores(user_id)

@app.get("/api/score/{user_id}/summary")
async def api_get_user_score_summary(user_id: str):
    return await get_user_score_summary(user_id)

@app.delete("/api/score/{user_id}/reset")
async def api_reset_user_scores(user_id: str):
    return await reset_user_scores(user_id)

from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
import jwt
from datetime import datetime, timedelta
import os

app = FastAPI(title="User Service", version="1.0.0")

# MongoDB connection - Atlas kullanımı için güncellendi
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from parent directory (where env.local and .env are located)
# This ensures they are loaded even if the service is run directly
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / "env.local")
load_dotenv(BASE_DIR / ".env")

MONGODB_URL = os.getenv("MONGODB_URL")
client = AsyncIOMotorClient(MONGODB_URL, serverSelectionTimeoutMS=5000, tlsAllowInvalidCertificates=True)
db = client.eduvisionai  # Database adı

# Health check endpoint
@app.get("/health")
async def health_check():
    """Servis sağlık kontrolü"""
    try:
        # MongoDB bağlantısını test et
        await client.admin.command('ping')
        return {"status": "healthy", "service": "user-service", "database": "connected"}
    except Exception as e:
        return {"status": "unhealthy", "service": "user-service", "database": "disconnected", "error": str(e)}

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.getenv("SECRET_KEY", "eduvision-secret-key-2024")

# Models
class UserRegister(BaseModel):
    email: str
    username: str
    password: str
    phone: Optional[str] = None
    disability_type: str  # "visual" or "hearing"
    profile_image: Optional[str] = None  # Base64 encoded image
    speech_rate: Optional[float] = 0.5  # Varsayılan ses hızı (yavaş)
    current_level: Optional[int] = 1  # Başlangıç seviyesi
    current_streak: Optional[int] = 0  # Başlangıç seri

class UserLogin(BaseModel):
    email: Optional[str] = None
    phone: Optional[str] = None
    password: str
    
    def __init__(self, **data):
        super().__init__(**data)
        # Email veya phone'dan en az biri olmalı
        if not self.email and not self.phone:
            raise ValueError("Either email or phone must be provided")

class UserUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    profile_image: Optional[str] = None
    speech_rate: Optional[float] = None

class PasswordUpdate(BaseModel):
    current_password: str
    new_password: str

class SpeechRateUpdate(BaseModel):
    speech_rate: float

class Token(BaseModel):
    access_token: str
    token_type: str
    user_id: str
    username: str

# Helper functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(user_id: str, username: str) -> str:
    expire = datetime.utcnow() + timedelta(days=30)  # 30 gün geçerli
    to_encode = {"user_id": user_id, "username": username, "exp": expire}
    return jwt.encode(to_encode, SECRET_KEY, algorithm="HS256")

# Routes
@app.post("/register", response_model=Token)
async def register(user_data: UserRegister):
    try:
        # Email kontrolü
        existing_user_by_email = await db.users.find_one({"email": user_data.email})
        if existing_user_by_email:
            raise HTTPException(status_code=400, detail="Email already registered")

        # Telefon numarası kontrolü (eğer telefon numarası verilmişse)
        if user_data.phone:
            existing_user_by_phone = await db.users.find_one({"phone": user_data.phone})
            if existing_user_by_phone:
                raise HTTPException(status_code=400, detail="Phone number already registered")

        # Debug: Gelen veriyi kontrol et
        print(f"📥 Registration request - Username: {user_data.username}, Email: {user_data.email}")
        print(f"📱 Phone: {user_data.phone}")
        print(f"🖼️ Profile image: {'Present' if user_data.profile_image else 'None'}")

        # Profil görseli boyut kontrolü (modeli mutasyona uğratmadan)
        profile_image_to_save = user_data.profile_image
        if profile_image_to_save:
            image_size_kb = len(profile_image_to_save) * 3 // 4 // 1024
            print(f"📏 Image size: ~{image_size_kb}KB")
            if image_size_kb > 1000:  # 1MB üstü ise kaydetme
                print(f"⚠️ Image too large: {image_size_kb}KB - skipping store")
                profile_image_to_save = None

        # Kullanıcı oluştur
        user_doc = {
            "email": user_data.email,
            "username": user_data.username,
            "password_hash": hash_password(user_data.password),
            "phone": user_data.phone,
            "disability_type": user_data.disability_type,
            "profile_image": profile_image_to_save,
            "speech_rate": user_data.speech_rate or 0.5,  # Varsayılan yavaş hız
            "created_at": datetime.utcnow(),
            "last_login": datetime.utcnow(),
            "is_active": True,
            "total_score": 0,
            "level": 1,
            "current_streak": 0
        }

        result = await db.users.insert_one(user_doc)
        user_id = str(result.inserted_id)

        # Debug: Kayıt sonrası kontrol
        print(f"✅ User created with ID: {user_id}")

        # Token oluştur
        access_token = create_access_token(user_id, user_data.username)

        return Token(
            access_token=access_token,
            token_type="bearer",
            user_id=user_id,
            username=user_data.username
        )

    except HTTPException:
        # Aynen fırlat
        raise
    except Exception as e:
        # Sunucu logu ve genel 500
        import traceback
        print(f"❌ Register error: {e}")
        print(f"❌ Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")

@app.post("/login", response_model=Token)
async def login(user_data: UserLogin):
    try:
        # Kullanıcıyı email veya phone ile bul
        query = {}
        if user_data.email:
            query["email"] = user_data.email
        elif user_data.phone:
            query["phone"] = user_data.phone
        
        print(f"🔍 Login attempt - Email: {user_data.email}, Phone: {user_data.phone}")
        
        user = await db.users.find_one(query)
        if not user:
            print(f"❌ User not found with query: {query}")
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        # Şifre kontrolü
        if not verify_password(user_data.password, user["password_hash"]):
            print(f"❌ Invalid password for user: {user.get('username', 'unknown')}")
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        print(f"✅ Login successful for user: {user['username']}")
        
        # Last login güncelle
        await db.users.update_one(
            {"_id": user["_id"]},
            {"$set": {"last_login": datetime.utcnow()}}
        )
        
        # Token oluştur
        user_id = str(user["_id"])
        access_token = create_access_token(user_id, user["username"])
        
        return Token(
            access_token=access_token,
            token_type="bearer",
            user_id=user_id,
            username=user["username"]
        )
        
    except HTTPException:
        # Aynen fırlat
        raise
    except Exception as e:
        # Sunucu logu ve genel 500
        import traceback
        print(f"❌ Login error: {e}")
        print(f"❌ Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")

@app.get("/profile/{user_id}")
async def get_profile(user_id: str):
    from bson import ObjectId
    
    try:
        user_object_id = ObjectId(user_id)
        user = await db.users.find_one({"_id": user_object_id})
    except:
        raise HTTPException(status_code=404, detail="Invalid user ID format")
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Password hash'i çıkar ve ObjectId'yi string'e çevir
    user.pop("password_hash", None)
    user["_id"] = str(user["_id"])
    
    return user

@app.put("/profile/{user_id}")
async def update_profile(user_id: str, user_data: UserUpdate):
    try:
        from bson import ObjectId
        
        # User ID'yi ObjectId'ye çevir
        try:
            user_object_id = ObjectId(user_id)
        except:
            raise HTTPException(status_code=400, detail="Invalid user ID format")
        
        # Kullanıcının var olup olmadığını kontrol et
        existing_user = await db.users.find_one({"_id": user_object_id})
        if not existing_user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Güncellenecek verileri hazırla
        update_data = {}
        
        # Username güncelleme
        if user_data.username is not None:
            # Username benzersizlik kontrolü
            username_exists = await db.users.find_one({
                "username": user_data.username,
                "_id": {"$ne": user_object_id}
            })
            if username_exists:
                raise HTTPException(status_code=400, detail="Username already taken")
            update_data["username"] = user_data.username
        
        # Email güncelleme
        if user_data.email is not None:
            # Email benzersizlik kontrolü
            email_exists = await db.users.find_one({
                "email": user_data.email,
                "_id": {"$ne": user_object_id}
            })
            if email_exists:
                raise HTTPException(status_code=400, detail="Email already registered")
            update_data["email"] = user_data.email
        
        # Phone güncelleme
        if user_data.phone is not None:
            # Phone benzersizlik kontrolü
            phone_exists = await db.users.find_one({
                "phone": user_data.phone,
                "_id": {"$ne": user_object_id}
            })
            if phone_exists:
                raise HTTPException(status_code=400, detail="Phone number already registered")
            update_data["phone"] = user_data.phone
        
        # Profile image güncelleme
        if user_data.profile_image is not None:
            # Profil görseli boyut kontrolü
            if user_data.profile_image:
                image_size_kb = len(user_data.profile_image) * 3 // 4 // 1024
                if image_size_kb > 1000:  # 1MB üstü ise kaydetme
                    raise HTTPException(status_code=400, detail="Profile image too large (max 1MB)")
            update_data["profile_image"] = user_data.profile_image
        
        # Speech rate güncelleme
        if user_data.speech_rate is not None:
            # Ses hızı validasyonu (0.1 - 2.0 arası)
            if user_data.speech_rate < 0.1 or user_data.speech_rate > 2.0:
                raise HTTPException(status_code=400, detail="Speech rate must be between 0.1 and 2.0")
            update_data["speech_rate"] = user_data.speech_rate
        
        # Güncelleme yap
        if update_data:
            update_data["updated_at"] = datetime.utcnow()
            await db.users.update_one(
                {"_id": user_object_id},
                {"$set": update_data}
            )
            
            print(f"✅ Profile updated for user {user_id}: {list(update_data.keys())}")
            return {"message": "Profile updated successfully", "updated_fields": list(update_data.keys())}
        else:
            return {"message": "No changes to update"}
            
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        print(f"❌ Update profile error: {e}")
        print(f"❌ Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")

@app.put("/profile/{user_id}/password")
async def update_password(user_id: str, password_data: PasswordUpdate):
    try:
        from bson import ObjectId
        import bcrypt
        
        # User ID'yi ObjectId'ye çevir
        try:
            user_object_id = ObjectId(user_id)
        except:
            raise HTTPException(status_code=400, detail="Invalid user ID format")
        
        # Kullanıcının var olup olmadığını kontrol et
        user = await db.users.find_one({"_id": user_object_id})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Mevcut şifreyi kontrol et
        if not bcrypt.checkpw(password_data.current_password.encode('utf-8'), user["password_hash"].encode('utf-8')):
            raise HTTPException(status_code=400, detail="Current password is incorrect")
        
        # Yeni şifre validasyonu
        if len(password_data.new_password) < 6:
            raise HTTPException(status_code=400, detail="New password must be at least 6 characters")
        
        # Yeni şifreyi hash'le
        salt = bcrypt.gensalt()
        new_password_hash = bcrypt.hashpw(password_data.new_password.encode('utf-8'), salt).decode('utf-8')
        
        # Şifreyi güncelle
        await db.users.update_one(
            {"_id": user_object_id},
            {"$set": {"password_hash": new_password_hash, "updated_at": datetime.utcnow()}}
        )
        
        print(f"✅ Password updated for user {user_id}")
        return {"message": "Password updated successfully"}
            
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        print(f"❌ Update password error: {e}")
        print(f"❌ Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")

@app.put("/profile/{user_id}/speech-rate")
async def update_speech_rate(user_id: str, speech_data: SpeechRateUpdate):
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
        
        # Ses hızı validasyonu (0.1 - 2.0 arası)
        if speech_data.speech_rate < 0.1 or speech_data.speech_rate > 2.0:
            raise HTTPException(status_code=400, detail="Speech rate must be between 0.1 and 2.0")
        
        # Ses hızını güncelle
        await db.users.update_one(
            {"_id": user_object_id},
            {"$set": {"speech_rate": speech_data.speech_rate, "updated_at": datetime.utcnow()}}
        )
        
        print(f"✅ Speech rate updated for user {user_id}: {speech_data.speech_rate}")
        return {"message": "Speech rate updated successfully", "speech_rate": speech_data.speech_rate}
            
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        print(f"❌ Update speech rate error: {e}")
        print(f"❌ Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)


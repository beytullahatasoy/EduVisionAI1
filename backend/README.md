# EduVisionAI Backend

Mikroservis mimarisinde geliştirilmiş, MongoDB Atlas ile çalışan backend sistemi.

## 🏗️ Mimari

```
Direct Services (Gatewaysiz)
├── User Service (Port 8001)
│   ├── POST /register - Kullanıcı kayıt
│   ├── POST /login - Kullanıcı giriş  
│   └── GET /profile/{user_id} - Profil bilgileri
├── Lesson Service (Port 8002)
│   ├── POST /progress/update - İlerleme güncelle
│   ├── GET /progress/{user_id} - Kullanıcı ilerlemesi
│   └── POST /session/start - Öğrenme oturumu
├── Scoring Service (Port 8003)
├── Animal Service (Port 8004)
└── Media Service (Port 8010)
```

## 🚀 Hızlı Başlangıç

### 1. Dependencies Kurulumu
```bash
pip install fastapi uvicorn motor pymongo passlib[bcrypt] PyJWT httpx
```

### 2. MongoDB Atlas Bağlantısı
MongoDB connection string'i her servisin `main.py` dosyasında tanımlı.
Kendi Atlas cluster'ınızı kullanmak için connection string'i güncelleyin.

### 3. Servisleri Başlat
```bash
python start_services.py
```

## 📡 API Endpoints

### Authentication (User Service - 8001)
- `POST /register` - Kullanıcı kayıt
- `POST /login` - Kullanıcı giriş
- `GET /profile/{user_id}` - Profil bilgileri

### Progress Tracking (Lesson Service - 8002)
- `POST /progress/update` - İlerleme güncelle
- `GET /progress/{user_id}` - Kullanıcı ilerlemesi
- `GET /progress/{user_id}/{category}` - Kategori ilerlemesi

### Health Check
- Her servis: `GET /health`

## 📊 Veri Modelleri

### User Registration
```json
{
  "email": "user@example.com",
  "username": "kullanici",
  "password": "sifre123",
  "disability_type": "visual"
}
```

### Progress Update
```json
{
  "user_id": "user_id_here",
  "category": "braille_alphabet",
  "items_completed": ["A", "B", "C"],
  "score_earned": 30,
  "session_time": 15,
  "accuracy": 0.9,
  "hints_used": 2
}
```

## 🔧 Konfigürasyon

Environment variables (örnek):
```bash
MONGODB_URL=mongodb://localhost:27017
SECRET_KEY=your-secret-key-here
# Media Service (opsiyonel)
HUAWEI_ACCESS_KEY=...
HUAWEI_SECRET_KEY=...
HUAWEI_BUCKET=...
```

## 🎯 Production Deployment

Cloud ortamında her servis ayrı container olarak deploy edilecek (reverse proxy önerilir):
- User Service → Internal network
- Lesson Service → Internal network
- MongoDB → Managed service (MongoDB Atlas)

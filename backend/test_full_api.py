#!/usr/bin/env python3
"""
Tüm API'leri Atlas ile test et
"""

import requests
import json
import sys
import os

def test_api():
    print("🚀 Full API Test - Atlas ile")
    print("=" * 50)
    
    # Gatewaysiz test: User/Lesson servislerine doğrudan istek at
    USER_BASE = os.getenv("USER_BASE", "http://localhost:8001")
    LESSON_BASE = os.getenv("LESSON_BASE", "http://localhost:8002")
    
    try:
        # 1. Health Check
        print("1️⃣ Health Check...")
        response = requests.get(f"{USER_BASE}/health")
        if response.status_code == 200:
            print("✅ Health check başarılı")
        else:
            print(f"❌ Health check başarısız: {response.status_code}")
            return False
        
        # 2. User Registration
        print("\n2️⃣ User Registration...")
        import random
        random_id = random.randint(1000, 9999)
        user_data = {
            "email": f"test{random_id}@eduvision.com",
            "username": f"testuser{random_id}",
            "password": "test123",
            "disability_type": "visual"
        }
        
        response = requests.post(f"{USER_BASE}/register", json=user_data)
        if response.status_code == 200:
            register_result = response.json()
            print(f"✅ Kayıt başarılı - User ID: {register_result['user_id']}")
            token = register_result['access_token']
            user_id = register_result['user_id']
        else:
            print(f"❌ Kayıt başarısız: {response.status_code} - {response.text}")
            return False
        
        # 3. User Login
        print("\n3️⃣ User Login...")
        login_data = {
            "email": f"test{random_id}@eduvision.com",
            "password": "test123"
        }
        
        response = requests.post(f"{USER_BASE}/login", json=login_data)
        if response.status_code == 200:
            login_result = response.json()
            print(f"✅ Giriş başarılı - Token alındı")
        else:
            print(f"❌ Giriş başarısız: {response.status_code} - {response.text}")
            return False
        
        # 4. Progress Update
        print("\n4️⃣ Progress Update...")
        progress_data = {
            "user_id": user_id,
            "category": "braille_alphabet",
            "items_completed": ["A", "B", "C"],
            "score_earned": 30,
            "session_time": 15,
            "accuracy": 0.9,
            "hints_used": 2
        }
        
        response = requests.post(f"{LESSON_BASE}/progress/update", json=progress_data)
        if response.status_code == 200:
            print("✅ Progress güncelleme başarılı")
        else:
            print(f"❌ Progress güncelleme başarısız: {response.status_code} - {response.text}")
            return False
        
        # 5. Get User Progress
        print("\n5️⃣ Get User Progress...")
        response = requests.get(f"{LESSON_BASE}/progress/{user_id}")
        if response.status_code == 200:
            progress_result = response.json()
            print(f"✅ Progress okundu - Total Score: {progress_result['user_info']['total_score']}")
        else:
            print(f"❌ Progress okuma başarısız: {response.status_code} - {response.text}")
            return False
        
        # 6. Get Profile
        print("\n6️⃣ Get Profile...")
        response = requests.get(f"{USER_BASE}/profile/{user_id}")
        if response.status_code == 200:
            profile = response.json()
            print(f"✅ Profil okundu - Username: {profile['username']}")
        else:
            print(f"❌ Profil okuma başarısız: {response.status_code} - {response.text}")
            return False
        
        print("\n" + "=" * 50)
        print("🎉 TÜM API TESTLERİ BAŞARILI!")
        print("✅ Backend tamamen çalışıyor")
        print("✅ Atlas bağlantısı aktif")
        print("✅ User kayıt/giriş çalışıyor")
        print("✅ Progress tracking çalışıyor")
        print("\n🚀 Mobile entegrasyona hazır!")
        return True
        
    except requests.exceptions.ConnectionError:
        print("❌ Backend servisleri çalışmıyor!")
        print("💡 Önce 'python start_services.py' çalıştır")
        return False
    except Exception as e:
        print(f"❌ Test hatası: {str(e)}")
        return False

if __name__ == "__main__":
    success = test_api()
    sys.exit(0 if success else 1)

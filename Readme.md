# EduVisionAI 🎙️📚

**AI-Powered Educational Assistant for Visually and Hearing Impaired Individuals**

**EduVisionAI** is a comprehensive mobile education platform designed to transform the learning experience for students with special needs. By leveraging advanced Artificial Intelligence and Cloud technologies, it provides a tailored educational environment for **visually and hearing-impaired** individuals.

Aligned with the **United Nations Sustainable Development Goals (SDG-4: Quality Education)**, this project aims to bridge the educational gap and ensure inclusive, equitable, and accessible learning opportunities for all.

---

## 🚀 Key Features

### 👁️ Module for the Visually Impaired
- **Voice-First Interaction:** A completely audio-based user interface using Text-to-Speech (TTS) technology.
- **Braille Training:** Interactive lessons for learning Braille alphabet, numbers, and punctuation using audio and **Haptic Feedback** (vibrations).
- **Audio Quizzes:** Reinforcement learning through voice-guided tests and assessments.

### 👂 Module for the Hearing Impaired
- **Visual Learning:** Comprehensive visual guides for Sign Language alphabet, numbers, and daily vocabulary.
- **AI Object Recognition:** Real-time object and letter recognition using **Huawei ModelArts**. Students can point their camera at objects to learn their sign language equivalents.
- **Haptic Feedback:** Validates correct or incorrect answers through distinct vibration patterns.

### 🔐 Core Platform Features
- **User & Profile Management:** Secure authentication, personalized profiles, and settings.
- **Gamification:** Engaging learning experience with points, levels (1-10), daily streaks, and achievement badges.
- **Progress Tracking:** Detailed graphical reports and analytics to monitor student progress.
- **Cloud Storage:** Secure storage for user profiles and media assets using **Huawei Cloud OBS**.
- **Multi-Language Support:** Full support for Turkish (TR) and English (EN).

---

## 🏗️ System Architecture

EduVisionAI is built on a scalable **Microservices Architecture** to ensure reliability and maintainability.

### Mobile Application
- **Framework:** React Native (Expo)
- **Key Libraries:** `expo-speech` (TTS), `expo-haptics` (Feedback), `expo-camera` (AI Vision)

### Backend Services (Python FastAPI)
The backend is composed of isolated microservices, each responsible for a specific domain:

| Service | Port | Description |
|:--------|:-----|:------------|
| **Gateway** | 8000 | (Optional) API Gateway for unified entry point. |
| **User-Service** | 8001 | Authentication (JWT), user registration, and profile management. |
| **Lesson-Service** | 8002 | Manages curriculum, lessons, and educational content. |
| **Scoring-Service** | 8003 | Handles gamification logic (points, levels, streaks) and statistics. |
| **Animal-Service** | 8004 | Educational service for animal sounds and information (FreeSound API). |
| **Media-Service** | 8010 | Handles file streaming and storage via **Huawei Cloud OBS**. |
| **ModelArts-Proxy** | 8011 | Proxy service for **Huawei ModelArts** AI inference. |

### Infrastructure
- **Database:** MongoDB Atlas (Cloud)
- **Cloud Provider:** Huawei Cloud (OBS for storage, ModelArts for AI, IAM for security)
- **Containerization:** Docker & Kubernetes ready.

---

## 📂 Project Structure

```bash
EduVisionAI/
├── mobile/                    # React Native (Expo) mobile application
│   ├── src/
│   │   ├── screens/          # UI Screens (Braille, Hearing, Profile, etc.)
│   │   ├── components/       # Reusable UI components
│   │   ├── services/         # API integration services
│   │   └── context/          # State management (Language, Theme)
│   └── ...
├── backend/                   # Python Microservices
│   ├── user-service/         # Authentication & User Management (Port 8001)
│   ├── lesson-service/       # Lesson Content Management (Port 8002)
│   ├── summarizer-service/   # Scoring & Gamification Service (Port 8003)
│   ├── animal-service/       # Animal Sounds Service (Port 8004)
│   ├── media-service/        # Huawei OBS Integration (Port 8010)
│   ├── modelarts-proxy/      # Huawei ModelArts AI Proxy (Port 8011)
│   ├── start_services.py     # Utility script to launch all services
│   └── requirements.txt      # Shared Python dependencies
└── README.md
```

---

## 🛠️ Installation & Setup

### Prerequisites
- **Node.js** (v16 or higher)
- **Python** (v3.8 or higher)
- **MongoDB Atlas** Account/Connection String
- **Huawei Cloud** Account (for OBS and ModelArts features)

### 1. Extract Project Files
Extract the provided project ZIP file to your local machine.

```bash
cd EduVisionAI
```

### 2. Start Backend Services
For ease of development, a utility script is provided to launch all microservices simultaneously.

**Windows (PowerShell):**
```powershell
python backend/start_services.py
```
*This command opens a new terminal window, starts all configured services, and streams their logs.*

### 3. Start Mobile Application
```bash
cd mobile
npm install
npx expo start
```
*Scan the QR code with the Expo Go app on your Android/iOS device.*

---

## 🔧 Configuration

Create a `.env` file in the `backend/` directory (or within specific service folders) with the following credentials:

```env
# Database Configuration
MONGODB_URL=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority

# Huawei Cloud Configuration (Required for Media & AI features)
HUAWEI_ACCESS_KEY=YOUR_ACCESS_KEY
HUAWEI_SECRET_KEY=YOUR_SECRET_KEY
HUAWEI_REGION=tr-west-1
HUAWEI_BUCKET=eduvision-bucket
HUAWEI_PROJECT_ID=YOUR_PROJECT_ID
HUAWEI_IAM_ENDPOINT=https://iam.myhuaweicloud.com
MODELARTS_ENDPOINT=https://modelarts-infer.com
```

---

## 📱 User Scenarios

### Scenario 1: Hearing Impaired Student
1.  **Onboarding:** The student selects "Hearing Impaired" mode during registration.
2.  **Learning:** They access the **Visual Sign Language** modules to learn the alphabet.
3.  **AI Practice:** Using the **"Learn with AI"** feature, they point their phone camera at an object (e.g., an Apple).
4.  **Recognition:** The app identifies the object via **Huawei ModelArts** and immediately displays the corresponding Sign Language gesture.

### Scenario 2: Visually Impaired Student
1.  **Navigation:** The student navigates the app using voice commands and audio cues.
2.  **Braille Practice:** They select the "Braille Alphabet" lesson.
3.  **Haptic Learning:** As they touch the screen, the phone vibrates in specific patterns to simulate Braille dots, reinforcing tactile learning.
4.  **Assessment:** They complete an audio quiz and receive immediate voice feedback on their performance.

---

## 👥 Team: EduVisionAI

**EduVisionAI** is dedicated to developing accessible technologies for social good.

## 📄 License
This project is licensed under the **MIT License**.
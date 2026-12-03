# EduVisionAI

**An award-winning mobile learning prototype combining accessibility, artificial intelligence and Huawei Cloud.**

![React Native](https://img.shields.io/badge/React%20Native-Mobile-20232A?logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo-SDK%2054-000020?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Mobile-3178C6?logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white)
![Huawei Cloud](https://img.shields.io/badge/Huawei%20Cloud-ModelArts%20%26%20OBS-CF0A2C)

[Learning modules](#learning-modules) · [Architecture](#system-architecture) · [AI and cloud](#ai-and-cloud-integration) · [API reference](#api-reference) · [Setup](#development-setup) · [Limitations](#current-limitations)

## Overview

EduVisionAI is a competition prototype designed to make foundational learning more accessible to learners with visual or hearing impairments. It combines spoken instructions, touch-based exercises, sign-language videos and AI-assisted activities within a React Native application. Six independently implemented FastAPI services support user records, learning activities, scoring, audio retrieval, media delivery and image inference.

The project contributes to the goals of **UN Sustainable Development Goal 4 (Quality Education)** by exploring inclusive, multisensory learning experiences. It is not a clinically or educationally validated assistive product.

## Competition achievements

| Competition | Result | Source |
| --- | --- | --- |
| Huawei & BTK R&D Coding Marathon 2025 | **1st place in Türkiye** | [Dumlupınar University announcement](https://bilgisayar.dpu.edu.tr/tr/index/slide/11156/bolumumuz-ogrencisi-beytullah-atasoy-ve-ekibi-huawei-ar-ge-kodlama-maratonunda-birinci-oldu) |
| Huawei Developer Competition Europe 2025 | **2nd place** | [Fırat University announcement](https://yazilimtf.firat.edu.tr/news-detail/28105) |

The project was developed collaboratively by Team Simit Ops for the Huawei & BTK marathon and subsequently presented at the European competition.

[Competition journey and Medium article link (LinkedIn announcement)](https://tr.linkedin.com/posts/beytullah-atasoy_huawei-huaweicloud-kodlamamaratonu25-activity-7379176366862311424-CTHU)

## Learning modules

### Audio and haptic learning

| Module | Implemented interaction |
| --- | --- |
| Braille dot tutorial | Spoken instructions guide the learner to individual dot positions; touch feedback indicates progress. |
| Braille alphabet | Interactive dot selection, spoken letter descriptions, hints and scoring. |
| Braille numbers | Number patterns, spoken guidance and haptic feedback. |
| Story exercises | Listen to a generated story and question, then enter the first letter of the answer using Braille dots. |
| Animal practice | Retrieve animal sounds and practice associated letters using audio and touch. |

### Visual learning

| Module | Implemented interaction |
| --- | --- |
| Sign-language alphabet | Video-based alphabet learning with media retrieved through signed OBS URLs. |
| Sign-language numbers | Video lessons and interactive number practice. |
| AI image recognition | Capture a photo or select an image from the gallery and send it to the ModelArts inference proxy. |

The application uses localized Turkish and English resource files. Some instructions are still hard-coded in individual screens; full localization is not yet complete. Some additional vocabulary menu items are placeholders that navigate to the alphabet screen.

### Shared platform capabilities

- Account registration and login, profile editing and speech-rate settings.
- Points, levels, learning streaks and progress reports.
- Local storage of session information and language preferences.
- Spoken guidance through Expo Speech and tactile feedback through Expo Haptics.

## System architecture

```mermaid
flowchart TD
    Mobile[React Native / Expo mobile app]
    Mobile --> User[User service :8001]
    Mobile --> Lesson[Lesson service :8002]
    Mobile --> Score[Scoring service :8003]
    Mobile --> Animal[Animal service :8004]
    Mobile --> Media[Media service :8010]
    Mobile --> Vision[ModelArts proxy :8011]
    User --> DB[(MongoDB)]
    Lesson --> DB
    Score --> DB
    Lesson --> LLM[DeepSeek API]
    Animal --> Sound[Freesound API]
    Media --> OBS[Huawei Cloud OBS]
    Vision --> IAM[Huawei IAM]
    Vision --> ModelArts[Huawei ModelArts inference]
```

The mobile API client uses separate service addresses. The repository does not contain an implemented API gateway. The service startup script launches five services; the ModelArts proxy is a separate entry point. The diagram describes code-level integration, not a verified live deployment topology.

| Service | Default port | Responsibility |
| --- | ---: | --- |
| [User](backend/user-service/) | 8001 | Registration, login, profile, password and speech-rate updates |
| [Lesson](backend/lesson-service/) | 8002 | Progress records, learning sessions and story generation |
| [Scoring](backend/summarizer-service/) | 8003 | Points, levels, streaks and score summaries |
| [Animal](backend/animal-service/) | 8004 | Animal sound search through Freesound |
| [Media](backend/media-service/) | 8010 | OBS signed URLs and object streaming |
| [ModelArts proxy](backend/modelarts-proxy/) | 8011 | Huawei IAM authentication and image inference forwarding |

## AI and cloud integration

### Image recognition with Huawei ModelArts

```mermaid
sequenceDiagram
    participant L as Learner
    participant M as Mobile application
    participant P as ModelArts proxy
    participant I as Huawei IAM
    participant A as ModelArts
    L->>M: Capture or select an image
    M->>P: POST /infer (multipart image)
    P->>I: Obtain or refresh IAM token when needed
    P->>A: Forward image for inference
    A-->>P: Inference response
    P-->>M: Prediction result
    M-->>L: Present recognition feedback
```

The inference proxy integrates an external model endpoint. Model training datasets, model weights and independently measured recognition accuracy are not included in this repository; this project documents the inference integration rather than a reproducible model training pipeline.

### Story generation with DeepSeek

The lesson service requests a short story, a question and a single-character answer from the language model. A fallback collection of stories is available if generation fails. The mobile story exercise reads the text aloud and checks the learner's selected Braille pattern against the expected character.

### Cloud media and audio

The media service uses Huawei OBS to generate time-limited signed object URLs and stream objects. The sign-language screens request these URLs to retrieve learning videos. Animal-sound exercises use a separate Freesound search service.

## Technology stack

| Area | Technologies |
| --- | --- |
| Mobile | React Native 0.81, Expo SDK 54, React 19, TypeScript |
| Navigation and state | React Navigation, React Context, AsyncStorage |
| Accessibility and media | Expo Speech, Expo Haptics, Expo AV, Expo Image Picker |
| Backend | Python, FastAPI, Uvicorn, Pydantic, HTTPX |
| Persistence | MongoDB, Motor, PyMongo |
| Identity implementation | JWT issuance, password hashing |
| Cloud and AI | Huawei ModelArts, OBS, IAM, DeepSeek API |
| Audio content | Freesound API |

## API reference

Selected routes are listed below. Each service has its own FastAPI OpenAPI description, and the application uses service-specific base URLs. The lesson and scoring services also contain compatibility routes with an `/api` prefix.

| Service | Method | Route | Purpose |
| --- | --- | --- | --- |
| User | POST | `/register` | Register a user |
| User | POST | `/login` | Authenticate and issue a token |
| User | GET | `/profile/{user_id}` | Retrieve profile |
| User | PUT | `/profile/{user_id}` | Update profile |
| User | PUT | `/profile/{user_id}/password` | Update password |
| User | PUT | `/profile/{user_id}/speech-rate` | Update speech rate |
| Lesson | POST | `/progress/update` | Record learning progress |
| Lesson | GET | `/progress/{user_id}` | Retrieve progress |
| Lesson | GET | `/progress/{user_id}/{category}` | Retrieve category progress |
| Lesson | POST | `/session/start` | Start a learning session |
| Lesson | PUT | `/session/{session_id}/end` | End a learning session |
| Lesson | POST | `/stories/generate` | Generate a story exercise |
| Scoring | POST | `/score/` | Add score |
| Scoring | GET | `/score/{user_id}` | Retrieve scores |
| Scoring | GET | `/score/{user_id}/summary` | Retrieve score summary |
| Scoring | DELETE | `/score/{user_id}/reset` | Reset scores |
| Animal | GET | `/animal-sounds` | Search animal sounds |
| Media | GET | `/signed-url` | Generate a time-limited media URL |
| Media | GET | `/media/stream` | Stream an OBS object |
| ModelArts | POST | `/infer` | Forward an uploaded image |
| ModelArts | POST | `/infer-raw` | Forward raw inference input |

Each service also defines a `/health` route. A health response alone does not establish that every external integration is working.

## Development setup

> [!IMPORTANT]
> This repository is a competition prototype, not a production deployment. Before starting it or connecting it to any shared environment, review credential handling, replace historical credentials with your own authorized configuration, and implement appropriate endpoint authorization. Use an isolated development database and fictional user records only. Never reuse competition infrastructure or credentials without permission.

The steps below describe the repository structure and intended local workflow. They have not been verified end to end against the current external services. Some configuration changes are required for a fresh local deployment.

### 1. Clone the repository

```bash
git clone https://github.com/beytullahatasoy/EduVisionAI1.git
cd EduVisionAI1
```

Use a Python 3 development environment and a Node.js version compatible with Expo SDK 54. A MongoDB instance is required for the user, lesson and scoring services. Cloud-dependent features require separately authorized accounts and resources.

### 2. Prepare backend dependencies

There is no shared backend requirements file. Each service includes its own `requirements.txt`. Use isolated virtual environments if dependency versions conflict.

```bash
python -m venv .venv
# macOS / Linux
source .venv/bin/activate
# Windows PowerShell alternative: .\.venv\Scripts\Activate.ps1
python -m pip install -r backend/user-service/requirements.txt \
  -r backend/lesson-service/requirements.txt \
  -r backend/summarizer-service/requirements.txt \
  -r backend/animal-service/requirements.txt \
  -r backend/media-service/requirements.txt \
  -r backend/modelarts-proxy/requirements.txt requests httpx
```

The multi-line installation command uses a POSIX shell; on Windows PowerShell, run it on one line or install the requirements files individually. The dependency ranges are not a fully locked environment.

### 3. Configure a local environment

The startup script reads `backend/.env` and `backend/env.local`. Prefer the ignored `backend/.env` file and keep it out of Git. The following names are read by the relevant services; values are illustrative placeholders, not valid credentials.

```dotenv
MONGODB_URL=mongodb://127.0.0.1:27017
SECRET_KEY=replace-with-a-unique-development-secret
DEEPSEEK_API_KEY=your-authorized-key
FREESOUND_KEY=your-authorized-key
HUAWEI_ACCESS_KEY=your-authorized-access-key
HUAWEI_SECRET_KEY=your-authorized-secret-key
HUAWEI_BUCKET=your-development-bucket
HUAWEI_REGION=your-bucket-region
HUAWEI_PROJECT_ID=your-project-id
```

For independent service launches, export the relevant variables into the process environment. Some services load dotenv files themselves, while others rely on inherited environment variables. ModelArts IAM and endpoint configuration in the current prototype requires a separate configuration review and migration before safe use; the variables above do not configure that proxy automatically.

### 4. Start backend services

After reviewing and securing the local configuration, the existing helper can start the user, lesson, scoring, animal and media services:

```bash
python backend/start_services.py
```

The ModelArts proxy is not included in this helper. Its entry point is `backend/modelarts-proxy/main.py`; start it separately only after configuring an authorized inference endpoint and secure credential handling. FastAPI development documentation is available at each running service's `/docs` route.

### 5. Start the mobile application

```bash
cd mobile
npm ci
npx expo start
```

The existing API client and story service reference deployment-specific addresses. Running Expo alone does not redirect them to a local backend. Review `mobile/src/services/ApiService.ts` and `mobile/src/services/StoryService.ts` in a local development copy, and configure your own reachable service addresses before exercising backend-connected screens. A physical device must be able to reach the selected development services.

The original deployment is not required or assumed to be available. The instructions do not modify the committed configuration or invoke any historical service.

## Repository structure

```text
EduVisionAI1/
├── backend/
│   ├── user-service/
│   ├── lesson-service/
│   ├── summarizer-service/
│   ├── animal-service/
│   ├── media-service/
│   ├── modelarts-proxy/
│   ├── start_services.py
│   ├── test_full_api.py
│   └── README.md
├── mobile/
│   ├── App.tsx
│   ├── assets/
│   └── src/
│       ├── components/
│       ├── constants/
│       ├── contexts/
│       ├── i18n/
│       ├── screens/
│       ├── services/
│       └── utils/
└── Readme.md
```

See the [backend notes](backend/README.md) for additional historical implementation details. Where those notes differ from the current source, use the source files as the reference.

## Testing and verification

The repository includes [`test_full_api.py`](backend/test_full_api.py), an API smoke-test script covering registration, login, progress updates and profile retrieval. It creates test records and therefore should be run only against an isolated, authorized development database.

After configuring the local services, run from the repository root:

```bash
python backend/test_full_api.py
```

The script uses the `USER_BASE` and `LESSON_BASE` environment variables, with localhost defaults. It is not comprehensive coverage of all six services, mobile accessibility or cloud integrations. No automated test pass rate or external-service uptime is claimed.

## Team and competition journey

The original Huawei & BTK marathon project was developed by **Team Simit Ops**: Yusuf Aytaş, Beytullah Atasoy and Tülin Babalık Kopmaz, as documented in the [university announcement](https://bilgisayar.dpu.edu.tr/tr/index/slide/11156/bolumumuz-ogrencisi-beytullah-atasoy-ve-ekibi-huawei-ar-ge-kodlama-maratonunda-birinci-oldu). The European result is documented separately in the competition achievement links above.

The repository represents collaborative engineering work across accessible mobile experiences, backend services and cloud AI integration. Individual implementation responsibilities are not assigned here without a verified contribution record.

## Current limitations

- This is an educational competition prototype. Accessibility and learning outcomes have not been independently validated.
- Authentication is partially implemented; comprehensive endpoint authorization, privacy safeguards and production hardening are still required before deployment.
- Cloud-dependent features need authorized infrastructure and updated configuration. Deployment availability and model performance are not established by the source code alone.
- Turkish and English resources are present, but some strings and menu destinations remain incomplete.
- Containerization, Kubernetes manifests and CI workflows are not included in the current repository.
- No separate license file is present in the repository; confirm reuse permissions with the project team.


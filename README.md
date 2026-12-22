<div align="center">

# 👕 WARDROBE AI

**Your Wardrobe. Your Style. Your Intelligence.**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-DD2C00?logo=firebase&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google%20Gemini-8E75B2?logo=googlegemini&logoColor=white)

[Features](#-features) • [Architecture](#-architecture) • [Quick start](#-quick-start) • [Security](#-security)

</div>

---

## 📌 Overview

WARDROBE AI is a personal wardrobe assistant. Catalogue your clothes, get outfit ideas, plan what to wear and see what each item really costs you per wear.

## ✨ Features

| Feature | What it does |
|---|---|
| 📸 **Add clothing** | Gemini reads a photo of a garment and fills in its details |
| 👗 **Outfit studio** | AI outfit suggestions from your own wardrobe |
| 🛍️ **Shopping assistant** | Evaluates a purchase before you make it |
| 🧳 **Travel packing** | AI-optimised packing lists for trips |
| 📅 **Outfit calendar** | Plan and record what you wear |
| 🧺 **Laundry manager** | Track what needs washing |
| 📊 **Analytics** | Wear tracking and cost per wear |
| 🌗 **Themes** | Light and dark mode |

## 🏗️ Architecture

```mermaid
flowchart LR
    B[React app] -->|Google sign-in| A[Firebase Auth]
    B -->|wardrobe data| F[(Cloud Firestore)]
    B -->|/api/ai/*| S[Express server]
    S -->|API key stays on the server| G[Google Gemini]
```

## 🚀 Quick start

### Prerequisites
- Node.js 22 or later
- A Firebase project with Google sign-in and Cloud Firestore enabled
- A Gemini API key

### Install and run

```bash
git clone https://github.com/NeuralArjun/Wardrobe_AI.git
cd Wardrobe_AI
npm install
cp .env.example .env   # then fill in your values
npm run dev
```

The app runs at `http://localhost:3000`.

| Variable | Where to find it |
|---|---|
| `GEMINI_API_KEY` | Google AI Studio |
| `VITE_FIREBASE_*` | Firebase console → Project settings → Your apps |

## 🗂️ Project structure

```
.
├── server.ts          # Express server and Gemini endpoints
├── src/
│   ├── pages/         # One file per screen
│   ├── components/    # Shared UI
│   ├── context/       # Wardrobe state, sign-in and Firestore sync
│   └── lib/           # Firebase setup
├── design/            # HTML design mock-ups
└── firestore.rules    # Database security rules
```

## 🔐 Security

- Keep keys in `.env`, which git ignores. Never commit them.
- The Gemini key is used only on the server.
- Firebase web settings reach the browser by design, so restrict the API key in Google Cloud and keep the Firestore rules strict.

## 👤 Author

**Arjun Purushothaman** · [GitHub](https://github.com/NeuralArjun) · [LinkedIn](https://www.linkedin.com/in/arjunp369/)

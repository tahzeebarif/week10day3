# HealthCare Bot

An AI-powered healthcare assistant built with **Next.js** (Frontend) and **NestJS** (Backend). This application leverages large language models and intelligent agents to provide features such as a symptom checker, speech capabilities, and an interactive chatbot experience.

## Features

- **Interactive AI Chatbot**: Communicate with an intelligent AI assistant capable of helping with healthcare inquiries.
- **Symptom Checker**: Enter your symptoms to receive general guidance and recommendations using advanced language models.
- **Voice/Speech Queries**: Support for voice-based interactions and processing.
- **Authentication**: Secure user authentication and management (JWT, Passport).

## Tech Stack

### Frontend
- **Framework**: Next.js (React)
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **HTTP Client**: Axios
- **Notifications**: React Hot Toast

### Backend
- **Framework**: NestJS
- **Database**: MongoDB (Mongoose)
- **AI Integration**: LangChain, Groq SDK, OpenAI
- **Authentication**: JWT, bcryptjs

## Getting Started

### Prerequisites

- Node.js
- MongoDB instance (local or Atlas)

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables (create a `.env` file based on your configuration, e.g., MongoDB URI, API keys for Groq/OpenAI, JWT secret).
4. Start the development server:
   ```bash
   npm run start:dev
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Project Structure

- `/backend`: Contains the NestJS API code, including modules for chat, products, speech, symptom-checker, and authentication.
- `/frontend`: Contains the Next.js UI application, including pages, components, and API integration utilities.

## License

This project is unlicensed.

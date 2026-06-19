# ShopEase AI Customer Support Agent

A full-stack, AI-powered customer support agent built with LangGraph, FastAPI, and a premium dark glassmorphism frontend. It features an intelligent reasoning loop to process or deny e-commerce refunds based on strict company policy, real-time admin monitoring via WebSockets, and voice interaction using the Web Speech API.

## Features

- **Agentic Reasoning (LangGraph)**: The agent dynamically calls tools (CRM lookup, policy check, refund processing) and follows a state graph to make decisions.
- **Strict Policy Enforcement**: Capable of handling complex edge cases (e.g., 30-day windows, electronics exceptions, digital download denials, fraud escalation).
- **Real-Time Admin Dashboard**: See exactly how the agent is thinking. Tool inputs, outputs, and reasoning are streamed live via WebSockets.
- **Voice Pipeline**: Press and hold the mic to speak to the agent (Speech-to-Text). The agent replies using text-to-speech.
- **Premium UI**: Modern dark glassmorphism design system.

## Project Structure

- `/backend` - FastAPI server and LangGraph agent logic.
- `/frontend` - Pure HTML/CSS/JS single-page app (no build step needed).

## Setup Instructions

### 1. Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create a virtual environment and install dependencies:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```
3. Set up your environment variables:
   - Copy `.env.example` to `.env`
   - Add your `OPENAI_API_KEY` to the `.env` file.
   ```bash
   cp .env.example .env
   ```
4. Start the FastAPI server:
   ```bash
   uvicorn main:app --reload --port 8000
   ```

### 2. Frontend Setup

The frontend is a static site. You can serve it using any basic HTTP server.

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Start a local server (e.g., using Python):
   ```bash
   python -m http.server 3000
   ```
3. Open your browser and go to: `http://localhost:3000`

## Demo Walkthrough / Script

1. **Standard Refund**: Paste an email from the CRM (e.g., `emily.carter@gmail.com`) and ask for a refund. The agent will check the policy, see she is within 30 days and unused, and approve a full refund.
2. **Policy Violation (Digital Download)**: Use `daniel.rivera@hotmail.com` and ask to refund his Adobe license. The agent will strictly deny it based on the non-refundable category rule.
3. **Admin Monitoring**: While chatting, watch the right-hand panel. You will see the agent executing `lookup_customer_by_email`, reading the CRM data, checking the `check_refund_policy` tool, and finally executing `process_refund` or `deny_refund`.
4. **Voice Interaction**: Hold the microphone icon, speak your request, and listen to the agent reply.

## Architecture

- **Backend**: FastAPI + LangGraph + OpenAI `gpt-4o`.
- **Database**: Mock JSON database (`crm_database.json`) acting as the source of truth.
- **Frontend**: Vanilla JS with WebSockets for logs and Web Speech API for voice.

## Requirements

- Python 3.9+
- OpenAI API Key
- Modern web browser (Chrome/Edge recommended for best Web Speech API support)

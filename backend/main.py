import os
import json
import asyncio
from typing import List, Dict, Any
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from langchain_core.messages import HumanMessage

from models import ChatRequest, ChatResponse
from agent import agent_executor, get_and_clear_logs
from tools import load_db, load_policy

# Load environment variables
load_dotenv()

app = FastAPI(title="ShopEase AI Agent API")

# Configure CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins for demo purposes
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Store active sessions and their message history
sessions: Dict[str, List[Any]] = {}

# Store connected websockets for admin logs
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                pass

manager = ConnectionManager()

@app.get("/")
def read_root():
    return {"status": "ok", "message": "ShopEase AI Agent API is running."}

@app.get("/customers")
def get_customers():
    """Return mock CRM data for the admin panel."""
    db = load_db()
    return db

@app.get("/policy")
def get_policy():
    """Return refund policy for the admin panel."""
    return {"policy": load_policy()}

@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    session_id = request.session_id or "default_session"
    
    # Initialize session if not exists
    if session_id not in sessions:
        sessions[session_id] = []
        
    messages = sessions[session_id]
    
    # Add user message
    user_msg = HumanMessage(content=request.message)
    messages.append(user_msg)
    
    # Prepare state
    state = {
        "messages": messages,
        "customer_id": request.customer_id or "",
        "session_id": session_id
    }
    
    # Run the agent graph
    result = await asyncio.to_thread(agent_executor.invoke, state)
    
    # Update session messages with the result
    sessions[session_id] = result["messages"]
    
    # Get agent response
    final_message = result["messages"][-1].content
    
    # Get and broadcast logs
    logs = get_and_clear_logs()
    for log in logs:
        await manager.broadcast(log)
        
    return ChatResponse(
        response=final_message,
        session_id=session_id,
        reasoning_logs=logs
    )

@app.websocket("/ws/logs")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Just keep the connection open to receive broadcasts
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

import os
import json
from typing import TypedDict, Annotated, List, Dict, Any
from langgraph.graph import StateGraph, START, END, add_messages
from langgraph.prebuilt import ToolNode
from langchain_groq import ChatGroq
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage, SystemMessage, ToolMessage
from langchain_core.runnables import RunnableConfig
from pydantic import BaseModel
import logging

from tools import ALL_TOOLS

# Configure logging to store reasoning logs
reasoning_logs: List[Dict[str, Any]] = []

def log_reasoning(event_type: str, details: Any):
    log_entry = {
        "type": event_type,
        "details": details
    }
    reasoning_logs.append(log_entry)

def get_and_clear_logs() -> List[Dict[str, Any]]:
    global reasoning_logs
    logs = list(reasoning_logs)
    reasoning_logs.clear()
    return logs

class AgentState(TypedDict):
    messages: Annotated[List[BaseMessage], add_messages]
    customer_id: str
    session_id: str

# Define the model
def get_llm():
    return ChatGroq(model="llama-3.3-70b-versatile", temperature=0).bind_tools(ALL_TOOLS)

def agent_node(state: AgentState, config: RunnableConfig):
    llm = get_llm()
    messages = state["messages"]
    
    # We add a system message at the beginning if it doesn't exist
    if not any(isinstance(m, SystemMessage) for m in messages):
        sys_msg = SystemMessage(content="""You are an AI Customer Support Agent for ShopEase, an e-commerce company.
Your job is to assist customers with refund requests.
You must strictly follow the official refund policy. You have tools to look up the policy, customer details, order details, and process or deny refunds.

Workflow:
1. Identify the customer (ask for email or order ID if not provided).
2. Look up the customer in the CRM.
3. Look up the specific order details.
4. Check the refund policy.
5. Check the customer's refund history to ensure they haven't exceeded limits.
6. Make a decision:
   - If it meets all policy requirements, use `process_refund`.
   - If it violates the policy, use `deny_refund`.
   - If it's an edge case or the account is flagged, use `escalate_to_manager`.

Always explain your reasoning to the customer clearly and politely.
""")
        messages = [sys_msg] + messages

    response = llm.invoke(messages)
    
    # Log the LLM's raw output or tool calls
    if response.tool_calls:
        for tool_call in response.tool_calls:
            log_reasoning("tool_call", {
                "tool": tool_call["name"],
                "args": tool_call["args"]
            })
    else:
        log_reasoning("agent_message", {"content": response.content})
        
    return {"messages": [response]}

def create_agent_graph():
    workflow = StateGraph(AgentState)

    # Add nodes
    workflow.add_node("agent", agent_node)
    
    # Custom tool node to log tool results
    def tool_node(state: AgentState):
        tool_executor = ToolNode(ALL_TOOLS)
        result = tool_executor.invoke(state)
        
        # Log tool outputs
        for msg in result.get("messages", []):
            if isinstance(msg, ToolMessage):
                log_reasoning("tool_result", {
                    "tool_call_id": msg.tool_call_id,
                    "content": msg.content
                })
        return result

    workflow.add_node("tools", tool_node)

    # Add edges
    workflow.add_edge(START, "agent")
    
    def should_continue(state: AgentState):
        last_message = state["messages"][-1]
        if hasattr(last_message, "tool_calls") and last_message.tool_calls:
            return "tools"
        return END

    workflow.add_conditional_edges("agent", should_continue)
    workflow.add_edge("tools", "agent")

    return workflow.compile()



agent_executor = create_agent_graph()

from pydantic import BaseModel, Field
from typing import List, Optional, Literal, Union

class RefundHistoryItem(BaseModel):
    order_id: str
    date: str
    amount: float
    outcome: str

class Order(BaseModel):
    order_id: str
    product: str
    category: str
    price: float
    purchase_date: str
    status: str
    condition: str
    discount_percent: int
    has_original_packaging: bool

class Customer(BaseModel):
    customer_id: str
    name: str
    email: str
    phone: str
    account_standing: Literal["good", "flagged", "vip"]
    member_since: str
    orders: List[Order]
    refund_history: List[RefundHistoryItem]

class CRMDatabase(BaseModel):
    customers: List[Customer]

class ChatRequest(BaseModel):
    message: str
    customer_email: Optional[str] = None
    customer_id: Optional[str] = None
    session_id: Optional[str] = None

class ChatResponse(BaseModel):
    response: str
    session_id: str
    reasoning_logs: List[dict] = []

class RefundDecision(BaseModel):
    order_id: str
    approved: bool
    amount: float
    decision_type: Literal["full", "partial", "store_credit", "denied", "escalated"]
    reason: str

import json
from pathlib import Path
from typing import Dict, Any, List, Optional
from langchain_core.tools import tool
from datetime import datetime

# Paths
BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "data" / "crm_database.json"
POLICY_PATH = BASE_DIR / "data" / "refund_policy.md"

def load_db() -> Dict[str, Any]:
    with open(DB_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def save_db(data: Dict[str, Any]):
    with open(DB_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)

def load_policy() -> str:
    with open(POLICY_PATH, "r", encoding="utf-8") as f:
        return f.read()

@tool
def lookup_customer_by_email(email: str) -> str:
    """Find a customer profile by their email address. Returns JSON string of customer data or error."""
    db = load_db()
    for customer in db.get("customers", []):
        if customer.get("email", "").lower() == email.lower():
            return json.dumps(customer, indent=2)
    return json.dumps({"error": f"No customer found with email {email}"})

@tool
def lookup_customer_by_id(customer_id: str) -> str:
    """Find a customer profile by their customer ID. Returns JSON string of customer data or error."""
    db = load_db()
    for customer in db.get("customers", []):
        if customer.get("customer_id") == customer_id:
            return json.dumps(customer, indent=2)
    return json.dumps({"error": f"No customer found with ID {customer_id}"})

@tool
def lookup_order(order_id: str) -> str:
    """Find specific order details by order ID across all customers."""
    db = load_db()
    for customer in db.get("customers", []):
        for order in customer.get("orders", []):
            if order.get("order_id") == order_id:
                return json.dumps(order, indent=2)
    return json.dumps({"error": f"Order {order_id} not found."})

@tool
def check_refund_policy() -> str:
    """Retrieve the strict official refund policy rules."""
    return load_policy()

@tool
def check_refund_history(customer_id: str) -> str:
    """Check how many refunds a customer has had in their history."""
    db = load_db()
    for customer in db.get("customers", []):
        if customer.get("customer_id") == customer_id:
            return json.dumps(customer.get("refund_history", []), indent=2)
    return json.dumps({"error": f"Customer {customer_id} not found."})

@tool
def process_refund(customer_id: str, order_id: str, amount: float, reason: str, decision_type: str) -> str:
    """Process and log a refund decision.
    decision_type must be one of: 'full', 'partial', 'store_credit'.
    Returns success message.
    """
    db = load_db()
    for customer in db.get("customers", []):
        if customer.get("customer_id") == customer_id:
            # Check if order exists
            order_exists = any(o.get("order_id") == order_id for o in customer.get("orders", []))
            if not order_exists:
                return f"Error: Order {order_id} does not belong to customer {customer_id}"
            
            # Add to history
            new_refund = {
                "order_id": order_id,
                "date": datetime.now().strftime("%Y-%m-%d"),
                "amount": amount,
                "outcome": f"approved - {decision_type}",
                "reason": reason
            }
            customer.setdefault("refund_history", []).append(new_refund)
            save_db(db)
            return json.dumps({"status": "success", "message": f"Refund of {amount} ({decision_type}) processed successfully for order {order_id}."})
            
    return f"Error: Customer {customer_id} not found."

@tool
def deny_refund(customer_id: str, order_id: str, reason: str) -> str:
    """Deny a refund with a specific policy reason. Returns success message."""
    db = load_db()
    for customer in db.get("customers", []):
        if customer.get("customer_id") == customer_id:
            new_record = {
                "order_id": order_id,
                "date": datetime.now().strftime("%Y-%m-%d"),
                "amount": 0,
                "outcome": "denied",
                "reason": reason
            }
            customer.setdefault("refund_history", []).append(new_record)
            save_db(db)
            return json.dumps({"status": "success", "message": f"Refund denied for order {order_id}. Reason logged."})
            
    return f"Error: Customer {customer_id} not found."

@tool
def escalate_to_manager(customer_id: str, order_id: str, reason: str) -> str:
    """Flag a case for human manager review. Returns success message."""
    db = load_db()
    for customer in db.get("customers", []):
        if customer.get("customer_id") == customer_id:
            new_record = {
                "order_id": order_id,
                "date": datetime.now().strftime("%Y-%m-%d"),
                "amount": 0,
                "outcome": "escalated",
                "reason": reason
            }
            customer.setdefault("refund_history", []).append(new_record)
            save_db(db)
            return json.dumps({"status": "success", "message": f"Case escalated to manager for order {order_id}."})
            
    return f"Error: Customer {customer_id} not found."

ALL_TOOLS = [
    lookup_customer_by_email,
    lookup_customer_by_id,
    lookup_order,
    check_refund_policy,
    check_refund_history,
    process_refund,
    deny_refund,
    escalate_to_manager
]

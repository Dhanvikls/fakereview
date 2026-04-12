"""
============================================================
  FAKE REVIEW DETECTION SYSTEM - TCP SERVER (server.py)
============================================================
  This program acts as the SERVER in a TCP Client-Server model.
  It:
    1. Creates a TCP socket and listens for client connections
    2. Receives a review from the connected client
    3. Analyzes the review using fake-detection logic
    4. Sends back the result (Fake/Real + probability)
============================================================
"""

import socket   # For TCP socket programming
import re       # For text pattern matching


# ─────────────────────────────────────────────────────────────
#  STEP 1: Configure Server Settings
# ─────────────────────────────────────────────────────────────
HOST = '127.0.0.1'   # Localhost - server runs on this machine
PORT = 65432         # Port number the server will listen on
BUFFER = 4096        # Max bytes to receive at once


# ─────────────────────────────────────────────────────────────
#  STEP 2: Fake Review Detection Logic
# ─────────────────────────────────────────────────────────────
def analyze_review(review: str) -> tuple[str, int]:
    """
    Analyzes a review and returns (verdict, fake_probability %).

    Detection Rules:
      - Too short (< 10 characters)     → likely fake
      - Repeated words                  → likely fake
      - Spam keywords present           → likely fake
      - Excessive punctuation (!!!, ???)→ likely fake
      - ALL CAPS words                  → likely fake
    """

    score = 0          # Fake score accumulator (0-100)
    reasons = []       # List of reasons for the verdict

    review_lower = review.lower().strip()
    words = review_lower.split()

    # ── Rule 1: Too Short ──────────────────────────────────────
    if len(review.strip()) < 10:
        score += 40
        reasons.append("Review is suspiciously short")

    # ── Rule 2: Repeated Words ─────────────────────────────────
    if len(words) > 0:
        unique_words = set(words)
        repeat_ratio = 1 - (len(unique_words) / len(words))
        if repeat_ratio > 0.5:   # More than 50% repeated
            score += 30
            reasons.append(f"High word repetition ({repeat_ratio*100:.0f}%)")

    # ── Rule 3: Spam Keywords ──────────────────────────────────
    spam_keywords = [
        "best best", "amazing amazing", "buy now", "click here",
        "limited offer", "100% guaranteed", "free free", "act now",
        "must buy", "deal deal", "discount discount"
    ]
    for kw in spam_keywords:
        if kw in review_lower:
            score += 25
            reasons.append(f"Spam keyword detected: '{kw}'")
            break

    # ── Rule 4: Excessive Punctuation ─────────────────────────
    exclamations = review.count('!')
    questions    = review.count('?')
    if exclamations > 3 or questions > 3:
        score += 20
        reasons.append(f"Excessive punctuation (! x{exclamations}, ? x{questions})")

    # ── Rule 5: All-Caps Words ─────────────────────────────────
    caps_words = [w for w in review.split() if w.isupper() and len(w) > 2]
    if len(caps_words) >= 2:
        score += 15
        reasons.append(f"ALL-CAPS words detected: {caps_words[:3]}")

    # ── Clamp score to [0, 100] ────────────────────────────────
    score = min(score, 100)

    # ── Verdict ────────────────────────────────────────────────
    verdict = "🚨 FAKE REVIEW" if score >= 40 else "✅ REAL REVIEW"

    return verdict, score, reasons


# ─────────────────────────────────────────────────────────────
#  STEP 3: Format and Print a Separator Banner
# ─────────────────────────────────────────────────────────────
def banner(text):
    print("\n" + "═" * 55)
    print(f"  {text}")
    print("═" * 55)


# ─────────────────────────────────────────────────────────────
#  STEP 4: Main Server Loop
# ─────────────────────────────────────────────────────────────
def start_server():
    banner("FAKE REVIEW DETECTION SERVER — TCP Socket Mode")
    print(f"  Host : {HOST}")
    print(f"  Port : {PORT}")
    print("═" * 55)

    # Create a TCP socket (AF_INET = IPv4, SOCK_STREAM = TCP)
    server_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)

    # Allow reuse of port immediately after server restart
    server_socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)

    # Bind the socket to our HOST:PORT
    server_socket.bind((HOST, PORT))

    # Start listening (accept up to 5 queued connections)
    server_socket.listen(5)
    print(f"\n🟢 Server is LISTENING on {HOST}:{PORT} ...")
    print("   Waiting for a client to connect...\n")

    try:
        while True:   # Keep server running to accept multiple clients
            # ── Accept incoming client connection ──────────────
            client_socket, client_address = server_socket.accept()

            print("─" * 55)
            print(f"✅ CLIENT CONNECTED from {client_address[0]}:{client_address[1]}")
            print("─" * 55)

            # ── Receive the review data from client ────────────
            data = client_socket.recv(BUFFER)
            if not data:
                print("  [!] No data received. Closing connection.")
                client_socket.close()
                continue

            review = data.decode('utf-8')
            print(f"\n📩 REVIEW RECEIVED:")
            print(f"   \"{review}\"")

            # ── Analyze the review ─────────────────────────────
            verdict, probability, reasons = analyze_review(review)

            print(f"\n🔍 ANALYSIS COMPLETE:")
            print(f"   Verdict     : {verdict}")
            print(f"   Fake Prob   : {probability}%")
            print(f"   Reasons     : {', '.join(reasons) if reasons else 'None'}")

            # ── Prepare and send response back to client ───────
            response = (
                f"\n{'═'*45}\n"
                f"  DETECTION RESULT\n"
                f"{'═'*45}\n"
                f"  Verdict       : {verdict}\n"
                f"  Fake Prob.    : {probability}%\n"
                f"  Reasons       : {'; '.join(reasons) if reasons else 'None found'}\n"
                f"{'═'*45}\n"
            )

            client_socket.sendall(response.encode('utf-8'))
            print(f"\n📤 Result sent back to client {client_address[0]}:{client_address[1]}")

            # ── Close this client's connection ─────────────────
            client_socket.close()
            print(f"🔒 Connection with {client_address[0]}:{client_address[1]} CLOSED\n")
            print("   Waiting for next client...\n")

    except KeyboardInterrupt:
        print("\n\n🛑 Server manually stopped (Ctrl+C). Goodbye!")

    finally:
        server_socket.close()


# ─────────────────────────────────────────────────────────────
#  ENTRY POINT
# ─────────────────────────────────────────────────────────────
if __name__ == "__main__":
    start_server()
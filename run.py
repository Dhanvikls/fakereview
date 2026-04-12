"""
run.py — Single terminal launcher for Fake Review Detection System
Starts the server in the background, then runs the client interactively.
"""

import subprocess
import sys
import time
import os
import signal

# ── Step 1: Start the server in the background ──────────────
print("\n" + "═"*55)
print("  FAKE REVIEW DETECTION SYSTEM")
print("  Single Terminal Launcher")
print("═"*55)
print("\n🚀 Starting server in background...")

server = subprocess.Popen(
    [sys.executable, "server.py"],
    stdout=subprocess.PIPE,
    stderr=subprocess.PIPE
)

# Give server a moment to bind the port
time.sleep(1.5)

# Check server didn't crash immediately
if server.poll() is not None:
    print("❌ Server failed to start!")
    out, err = server.communicate()
    print(err.decode())
    sys.exit(1)

print("✅ Server is running (PID:", server.pid, ")")
print("─"*55)

# ── Step 2: Run the client interactively ────────────────────
try:
    client = subprocess.run([sys.executable, "client.py"])
except KeyboardInterrupt:
    pass

# ── Step 3: Shut down the server cleanly ────────────────────
print("\n🛑 Shutting down server...")
server.terminate()
try:
    server.wait(timeout=3)
except subprocess.TimeoutExpired:
    server.kill()

print("✅ Server stopped. Goodbye!\n")
"""
============================================================
  FAKE REVIEW DETECTION SYSTEM - TCP CLIENT (client.py)
============================================================
  This program acts as the CLIENT in a TCP Client-Server model.
  It:
    1. Pings the server to check if it is reachable (networking!)
    2. Connects to the server using a TCP socket
    3. Sends the user's review to the server
    4. Receives and displays the detection result
============================================================
"""

import socket      # For TCP socket programming
import subprocess  # To run system ping command
import platform    # To detect OS (Windows vs Linux/Mac)
import sys         # For exit on critical error


# ─────────────────────────────────────────────────────────────
#  STEP 1: Configure Server Connection Details
# ─────────────────────────────────────────────────────────────
HOST = '127.0.0.1'   # Server's IP address (localhost here)
PORT = 65432         # Server's port number (must match server.py)
BUFFER = 4096        # Max bytes to receive at once


# ─────────────────────────────────────────────────────────────
#  STEP 2: Helper - Print Separator Banner
# ─────────────────────────────────────────────────────────────
def banner(text):
    print("\n" + "═" * 55)
    print(f"  {text}")
    print("═" * 55)


# ─────────────────────────────────────────────────────────────
#  STEP 3: PING - Check if Server is Reachable
# ─────────────────────────────────────────────────────────────
def ping_server(host: str) -> bool:
    """
    Uses the system's ping command to check if the server host
    is reachable over the network BEFORE attempting TCP connection.

    Returns True if reachable, False otherwise.
    """
    print(f"\n🔔 PING CHECK — Testing connectivity to {host}...")
    print("─" * 55)

    # Determine OS-specific ping flags
    os_name = platform.system().lower()
    if os_name == "windows":
        # Windows: ping -n 4 (send 4 packets)
        ping_cmd = ["ping", "-n", "4", host]
    else:
        # Linux/Mac: ping -c 4 (send 4 packets)
        ping_cmd = ["ping", "-c", "4", host]

    print(f"  Command : {' '.join(ping_cmd)}")
    print("─" * 55)

    try:
        # Run ping command and capture output
        result = subprocess.run(
            ping_cmd,
            capture_output=True,   # Capture stdout & stderr
            text=True,             # Decode output as text
            timeout=10             # Wait max 10 seconds
        )

        # Print the full ping output (make networking VISIBLE)
        print(result.stdout)

        # Check return code: 0 = success (host reachable)
        if result.returncode == 0:
            print("✅ PING RESULT : Server is REACHABLE")
            return True
        else:
            print("❌ PING RESULT : Server is UNREACHABLE")
            if result.stderr:
                print(f"   Error: {result.stderr.strip()}")
            return False

    except subprocess.TimeoutExpired:
        print("❌ PING RESULT : Timed out — Server UNREACHABLE")
        return False
    except FileNotFoundError:
        # ping not available on this system
        print("⚠️  PING RESULT : 'ping' command not found. Skipping check.")
        return True   # Assume reachable and try anyway


# ─────────────────────────────────────────────────────────────
#  STEP 4: Main Client Logic
# ─────────────────────────────────────────────────────────────
def start_client():
    banner("FAKE REVIEW DETECTION CLIENT — TCP Socket Mode")
    print(f"  Target Server : {HOST}:{PORT}")
    print("═" * 55)

    # ── PING the server first ─────────────────────────────────
    reachable = ping_server(HOST)

    if not reachable:
        print("\n🛑 Cannot reach server. Please make sure server.py is running.")
        print("   Start it with: python server.py")
        sys.exit(1)

    # ── Get review input from user ────────────────────────────
    print("\n" + "─" * 55)
    print("  ENTER YOUR REVIEW BELOW")
    print("─" * 55)
    review = input("  📝 Your Review : ").strip()

    if not review:
        print("❌ Empty review. Exiting.")
        sys.exit(1)

    # ── Create TCP Socket and Connect to Server ───────────────
    print(f"\n🔌 Connecting to server at {HOST}:{PORT} via TCP...")

    try:
        # Create TCP socket (AF_INET = IPv4, SOCK_STREAM = TCP)
        client_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)

        # Attempt connection to server
        client_socket.connect((HOST, PORT))
        print(f"✅ CONNECTED to server {HOST}:{PORT} successfully!")

        # ── Send the review to the server ─────────────────────
        print(f"\n📤 SENDING REVIEW to server...")
        print(f"   \"{review}\"")

        # Encode string to bytes and send via TCP socket
        client_socket.sendall(review.encode('utf-8'))
        print("✅ Review sent!")

        # ── Receive the result from the server ────────────────
        print("\n⏳ Waiting for server analysis result...")

        data = client_socket.recv(BUFFER)

        if data:
            result = data.decode('utf-8')
            print("\n📬 RESPONSE RECEIVED FROM SERVER:")
            print(result)
        else:
            print("⚠️  No response received from server.")

        # ── Close the connection ──────────────────────────────
        client_socket.close()
        print("🔒 Connection closed.\n")

    except ConnectionRefusedError:
        print(f"\n❌ CONNECTION REFUSED — Is server.py running on port {PORT}?")
        print("   Run: python server.py")
        sys.exit(1)

    except Exception as e:
        print(f"\n❌ Unexpected error: {e}")
        sys.exit(1)


# ─────────────────────────────────────────────────────────────
#  ENTRY POINT
# ─────────────────────────────────────────────────────────────
if __name__ == "__main__":
    start_client()
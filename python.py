#!/usr/bin/env python3
"""
Stories Server - Telegram Bot & Web Server
A secure, multi-tier storage backend for managing story uploads and system status.

Features:
1. Telegram Bot Integration (pyTelegramBotAPI):
   - Prompts for username/password upon start.
   - Validates user credentials or registers new users.
   - Grants Lifetime Free SSD 64GB tier upon successful registration.
   - Generates an active IP / browser access URL.
   - Handles unlock codes for tier upgrades:
     * SSD 128GB: ?Aa12345.$
     * SSD 256GB: ?Aa12345.#
     * SSD 512GB: ?Aa12345.@
     * SSD 1TB:   ?Aa12345
   - Provides a /status command for instant storage and access reporting.

2. Flask Web Interface:
   - /signup: Web-based user registration.
   - /signin: Secure session login.
   - /logout: Secure session clearance.
   - /status: Rich web dashboard showing active tier, storage utilization, and server information.

Requirements:
    pip install Flask pyTelegramBotAPI

Usage:
    export TELEGRAM_BOT_TOKEN="8916174837:AAHpB-2jdLkjknXmWQXAvtkeZZ4SYAK8j8c"
    python python.py
"""

import os
import sys
import uuid
import threading
import socket
from datetime import datetime
from flask import Flask, request, render_template_string, redirect, url_for, session, jsonify, send_from_directory
from werkzeug.utils import secure_filename

# Attempt to import telebot safely
try:
    import telebot
except ImportError:
    print("[!] Warning: 'pyTelegramBotAPI' is not installed. Please run: pip install pyTelegramBotAPI")
    telebot = None

# -----------------------------------------------------------------------------
# Configuration & Constants
# -----------------------------------------------------------------------------
PORT = 5000
HOST = "0.0.0.0"
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Storage Tiers & Unlocks
TIERS = {
    "SSD 64GB": {"size": "64GB", "desc": "Lifetime Free"},
    "SSD 128GB": {"size": "128GB", "desc": "Premium Starter", "code": "?Aa12345.$"},
    "SSD 256GB": {"size": "256GB", "desc": "Pro Storage", "code": "?Aa12345.#"},
    "SSD 512GB": {"size": "512GB", "desc": "Enterprise Tier", "code": "?Aa12345.@"},
    "SSD 1TB": {"size": "1TB", "desc": "Ultimate Storage", "code": "?Aa12345"}
}

# In-memory database (For production, use SQLite/PostgreSQL)
USERS_DB = {}          # {username: {"password": pwd, "tier": "SSD 64GB", "unlocked_at": datetime, "stories_count": 0}}
TELEGRAM_SESSIONS = {} # {chat_id: {"step": "INIT", "username": None, "password": None}}

# Helper to find local IP
def get_local_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"

LOCAL_IP = get_local_ip()

def get_web_url():
    app_url = os.environ.get("APP_URL")
    if app_url and "MY_APP_URL" not in app_url and app_url.strip():
        return app_url.rstrip("/")
    return "https://webdataserver-bot.onrender.com"

WEB_URL = get_web_url()

# -----------------------------------------------------------------------------
# Flask Web App setup
# -----------------------------------------------------------------------------
app = Flask(__name__)
app.secret_key = os.urandom(24)

# Responsive HTML Template (Single-file style to avoid directory requirements)
DASHBOARD_TEMPLATE = """
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Stories Server - Dashboard</title>
    <style>
        :root {
            --bg-color: #f8fafc;
            --card-bg: #ffffff;
            --text-main: #0f172a;
            --text-muted: #64748b;
            --primary: #2563eb;
            --primary-hover: #1d4ed8;
            --border: #e2e8f0;
            --success: #10b981;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: var(--bg-color);
            color: var(--text-main);
            margin: 0;
            padding: 0;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
        }
        .container {
            width: 100%;
            max-width: 520px;
            padding: 24px;
            box-sizing: border-box;
        }
        .card {
            background-color: var(--card-bg);
            border: 1px solid var(--border);
            border-radius: 12px;
            padding: 32px;
            box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05);
        }
        h1, h2 {
            margin-top: 0;
            font-weight: 700;
            color: var(--text-main);
        }
        h1 { font-size: 24px; margin-bottom: 8px; text-align: center; }
        .subtitle {
            color: var(--text-muted);
            text-align: center;
            margin-bottom: 28px;
            font-size: 14px;
        }
        .form-group {
            margin-bottom: 18px;
        }
        label {
            display: block;
            font-size: 13px;
            font-weight: 600;
            margin-bottom: 6px;
            color: var(--text-main);
        }
        input[type="text"], input[type="password"] {
            width: 100%;
            padding: 10px 12px;
            border: 1px solid var(--border);
            border-radius: 6px;
            box-sizing: border-box;
            font-size: 14px;
            transition: border-color 0.15s;
        }
        input:focus {
            outline: none;
            border-color: var(--primary);
        }
        .btn {
            display: block;
            width: 100%;
            padding: 11px;
            background-color: var(--primary);
            color: white;
            border: none;
            border-radius: 6px;
            font-weight: 600;
            font-size: 14px;
            cursor: pointer;
            text-align: center;
            text-decoration: none;
            transition: background-color 0.15s;
        }
        .btn:hover {
            background-color: var(--primary-hover);
        }
        .btn-outline {
            background-color: transparent;
            color: var(--text-muted);
            border: 1px solid var(--border);
            margin-top: 10px;
        }
        .btn-outline:hover {
            background-color: #f1f5f9;
            color: var(--text-main);
        }
        .flash {
            padding: 10px 12px;
            border-radius: 6px;
            font-size: 13px;
            margin-bottom: 16px;
            background-color: #fee2e2;
            color: #991b1b;
            border: 1px solid #fca5a5;
        }
        .success-flash {
            background-color: #d1fae5;
            color: #065f46;
            border: 1px solid #6ee7b7;
        }
        .status-row {
            display: flex;
            justify-content: space-between;
            padding: 12px 0;
            border-bottom: 1px solid var(--border);
            font-size: 14px;
        }
        .status-row:last-of-type {
            border-bottom: none;
        }
        .status-label {
            color: var(--text-muted);
        }
        .status-value {
            font-weight: 600;
        }
        .badge {
            background-color: #dbeafe;
            color: #1e40af;
            padding: 2px 8px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: 600;
        }
        .badge-free {
            background-color: #ecfdf5;
            color: #065f46;
        }
        .upgrade-section {
            margin-top: 24px;
            padding-top: 20px;
            border-top: 1px dashed var(--border);
        }
        .nav-bar {
            display: flex;
            justify-content: space-around;
            border-bottom: 1px solid var(--border);
            margin-bottom: 24px;
            padding-bottom: 12px;
        }
        .nav-link {
            text-decoration: none;
            color: var(--text-muted);
            font-size: 13px;
            font-weight: 600;
            padding: 6px 12px;
            border-radius: 6px;
            transition: all 0.15s;
        }
        .nav-link:hover {
            color: var(--text-main);
            background-color: #f1f5f9;
        }
        .nav-link.active {
            color: white;
            background-color: var(--primary);
        }
        .file-card {
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 16px;
            margin-bottom: 12px;
            background: white;
            display: flex;
            justify-content: space-between;
            align-items: center;
            box-shadow: 0 1px 3px rgba(0,0,0,0.05);
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="card">
            {% if page in ['status', 'files', 'fileslist'] %}
                <div class="nav-bar">
                    <a href="/status" class="nav-link {% if page == 'status' %}active{% endif %}">📊 Status</a>
                    <a href="/files" class="nav-link {% if page == 'files' %}active{% endif %}">📁 Upload</a>
                    <a href="/fileslist" class="nav-link {% if page == 'fileslist' %}active{% endif %}">📋 My Files</a>
                </div>
            {% endif %}
            {% if page == 'signin' %}
                <h1>Sign In</h1>
                <p class="subtitle">Access your Stories Server storage</p>
                {% if error %}<div class="flash">{{ error }}</div>{% endif %}
                <form action="/signin" method="POST">
                    <div class="form-group">
                        <label for="username">Username</label>
                        <input type="text" id="username" name="username" required autocomplete="off">
                    </div>
                    <div class="form-group">
                        <label for="password">Password</label>
                        <input type="password" id="password" name="password" required>
                    </div>
                    <button type="submit" class="btn">Sign In</button>
                </form>
                <a href="/signup" class="btn btn-outline">Don't have an account? Sign Up</a>

            {% elif page == 'signup' %}
                <h1>Sign Up</h1>
                <p class="subtitle">Register to unlock SSD 64GB Lifetime Free</p>
                {% if error %}<div class="flash">{{ error }}</div>{% endif %}
                <form action="/signup" method="POST">
                    <div class="form-group">
                        <label for="username">Choose Username</label>
                        <input type="text" id="username" name="username" required autocomplete="off">
                    </div>
                    <div class="form-group">
                        <label for="password">Choose Password</label>
                        <input type="password" id="password" name="password" required>
                    </div>
                    <button type="submit" class="btn">Register Account</button>
                </form>
                <a href="/signin" class="btn btn-outline">Already registered? Sign In</a>

            {% elif page == 'status' %}
                <h1>Stories Server</h1>
                <p class="subtitle">System and Storage Status</p>
                
                {% if success %}<div class="flash success-flash">{{ success }}</div>{% endif %}
                {% if error %}<div class="flash">{{ error }}</div>{% endif %}

                <div class="status-row">
                    <span class="status-label">User Account</span>
                    <span class="status-value">{{ username }}</span>
                </div>
                <div class="status-row">
                    <span class="status-label">Storage Tier</span>
                    <span class="status-value">
                        <span class="badge {% if tier == 'SSD 64GB' %}badge-free{% endif %}">{{ tier }}</span>
                    </span>
                </div>
                <div class="status-row">
                    <span class="status-label">Total Storage</span>
                    <span class="status-value">{{ size }}</span>
                </div>
                <div class="status-row">
                    <span class="status-label">Server IP Address</span>
                    <span class="status-value">{{ ip_address }}</span>
                </div>
                <div class="status-row">
                    <span class="status-label">Stories Saved</span>
                    <span class="status-value">{{ stories_count }} / Unlimited</span>
                </div>

                <div class="upgrade-section">
                    <h2>Upgrade Storage</h2>
                    <p style="font-size: 13px; color: var(--text-muted); margin-bottom: 12px;">
                        Enter a valid unlock code received from the Telegram Bot to expand your SSD tier instantly.
                    </p>
                    <form action="/status" method="POST">
                        <div class="form-group">
                            <input type="text" name="unlock_code" placeholder="Enter Unlock Code (e.g. ?Aa12345)" required autocomplete="off">
                        </div>
                        <button type="submit" class="btn">Apply Unlock Code</button>
                    </form>
                </div>

                <a href="/logout" class="btn btn-outline" style="margin-top: 20px;">Sign Out / Logout</a>

            {% elif page == 'files' %}
                <h1>Upload Document / Note</h1>
                <p class="subtitle">Securely transfer documents to your SSD Node</p>
                {% if error %}<div class="flash">{{ error }}</div>{% endif %}
                {% if success %}<div class="flash success-flash">{{ success }}</div>{% endif %}
                <form action="/files" method="POST" enctype="multipart/form-data">
                    <div class="form-group">
                        <label for="file">Select File (Document, PDF, Image, etc.)</label>
                        <input type="file" id="file" name="file" required style="display: block; width: 100%; padding: 12px; border: 1px dashed var(--border); border-radius: 6px; box-sizing: border-box; background: #fafafa; margin-bottom: 12px; font-size: 14px;">
                    </div>
                    <button type="submit" class="btn">Upload Securely</button>
                </form>

            {% elif page == 'fileslist' %}
                <h1>My Secure Files</h1>
                <p class="subtitle">Review and download your stored documents</p>
                {% if files|length == 0 %}
                    <div style="text-align: center; color: var(--text-muted); padding: 40px 20px; border: 1px dashed var(--border); border-radius: 8px;">
                        No documents stored yet. Send files to the Telegram Bot or upload in the "Upload" tab!
                    </div>
                {% else %}
                    <div class="files-list">
                        {% for file in files %}
                            <div class="file-card">
                                <div>
                                    <div style="font-weight: 600; color: var(--text-main); font-size: 14px; margin-bottom: 4px; word-break: break-all;">{{ file.original_name }}</div>
                                    <div style="font-size: 11px; color: var(--text-muted);">Uploaded: {{ file.uploaded_at }} | Size: {{ file.size_kb }} KB</div>
                                </div>
                                <a href="/download/{{ file.file_id }}" class="btn" style="width: auto; padding: 6px 12px; font-size: 12px; margin-top: 0; text-decoration: none;">Download</a>
                            </div>
                        {% endfor %}
                    </div>
                {% endif %}
            {% endif %}
        </div>
    </div>
</body>
</html>
"""

@app.route('/')
def home():
    if "username" in session:
        return redirect(url_for('status_page'))
    return redirect(url_for('signin'))

@app.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        password = request.form.get('password', '').strip()
        
        if not username or not password:
            return render_template_string(DASHBOARD_TEMPLATE, page='signup', error="All fields are required.")
        
        if username in USERS_DB:
            return render_template_string(DASHBOARD_TEMPLATE, page='signup', error="Username is already taken.")
        
        # Register user with default 64GB tier
        USERS_DB[username] = {
            "password": password,
            "tier": "SSD 64GB",
            "unlocked_at": datetime.now(),
            "stories_count": 0
        }
        session['username'] = username
        return redirect(url_for('status_page', success="Successfully registered! SSD 64GB Lifetime Free active."))
    
    return render_template_string(DASHBOARD_TEMPLATE, page='signup')

@app.route('/signin', methods=['GET', 'POST'])
def signin():
    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        password = request.form.get('password', '').strip()
        
        if username in USERS_DB and USERS_DB[username]["password"] == password:
            session['username'] = username
            return redirect(url_for('status_page'))
        else:
            return render_template_string(DASHBOARD_TEMPLATE, page='signin', error="Invalid username or password.")
            
    return render_template_string(DASHBOARD_TEMPLATE, page='signin')

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('signin'))

@app.route('/status', methods=['GET', 'POST'])
def status_page():
    if 'username' not in session:
        return redirect(url_for('signin'))
    
    username = session['username']
    user_info = USERS_DB[username]
    
    success_msg = request.args.get('success')
    error_msg = None
    
    if request.method == 'POST':
        code = request.form.get('unlock_code', '').strip()
        matched_tier = None
        for tier_name, tier_data in TIERS.items():
            if "code" in tier_data and tier_data["code"] == code:
                matched_tier = tier_name
                break
                
        if matched_tier:
            user_info["tier"] = matched_tier
            success_msg = f"Storage successfully upgraded to {matched_tier}!"
        else:
            error_msg = "Invalid unlock code. Upgrade failed."
            
    tier = user_info["tier"]
    size = TIERS[tier]["size"]
    
    return render_template_string(
        DASHBOARD_TEMPLATE,
        page='status',
        username=username,
        tier=tier,
        size=size,
        stories_count=user_info["stories_count"],
        ip_address=WEB_URL,
        success=success_msg,
        error=error_msg
    )

@app.route('/files', methods=['GET', 'POST'])
def upload_file_page():
    if 'username' not in session:
        return redirect(url_for('signin'))
    
    username = session['username']
    user_info = USERS_DB[username]
    if "files" not in user_info:
        user_info["files"] = []
        
    error_msg = None
    success_msg = None
    
    if request.method == 'POST':
        if 'file' not in request.files:
            error_msg = "No file selected."
        else:
            file = request.files['file']
            if file.filename == '':
                error_msg = "No file selected."
            else:
                filename = secure_filename(file.filename)
                unique_filename = f"{uuid.uuid4().hex}_{filename}"
                file_path = os.path.join(UPLOAD_FOLDER, unique_filename)
                file.save(file_path)
                
                # Check file size
                file_size_kb = round(os.path.getsize(file_path) / 1024, 2)
                
                file_entry = {
                    "file_id": uuid.uuid4().hex[:8],
                    "filename": unique_filename,
                    "original_name": filename,
                    "size_kb": file_size_kb,
                    "uploaded_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                }
                user_info["files"].append(file_entry)
                user_info["stories_count"] = len(user_info["files"])
                success_msg = f"File '{filename}' successfully stored on secure SSD nodes!"
                
    return render_template_string(
        DASHBOARD_TEMPLATE,
        page='files',
        username=username,
        success=success_msg,
        error=error_msg
    )

@app.route('/fileslist')
def files_list_page():
    if 'username' not in session:
        return redirect(url_for('signin'))
        
    username = session['username']
    user_info = USERS_DB[username]
    if "files" not in user_info:
        user_info["files"] = []
        
    return render_template_string(
        DASHBOARD_TEMPLATE,
        page='fileslist',
        username=username,
        files=user_info["files"]
    )

@app.route('/download/<file_id>')
def download_file(file_id):
    if 'username' not in session:
        return redirect(url_for('signin'))
        
    username = session['username']
    user_info = USERS_DB[username]
    
    # Locate the file entry
    file_entry = None
    for f in user_info.get("files", []):
        if f["file_id"] == file_id:
            file_entry = f
            break
            
    if not file_entry:
        return "File not found or unauthorized.", 404
        
    return send_from_directory(
        UPLOAD_FOLDER,
        file_entry["filename"],
        as_attachment=True,
        download_name=file_entry["original_name"]
    )

# API Endpoint for bot coordination
@app.route('/api/bot/register', methods=['POST'])
def bot_register():
    data = request.json or {}
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({"success": False, "message": "Missing username or password"}), 400
        
    if username in USERS_DB:
        # Check password for signin
        if USERS_DB[username]["password"] == password:
            return jsonify({
                "success": True, 
                "message": "Logged in", 
                "tier": USERS_DB[username]["tier"],
                "ip": WEB_URL
            })
        else:
            return jsonify({"success": False, "message": "Username taken / Incorrect password"}), 401
            
    # Register new
    USERS_DB[username] = {
        "password": password,
        "tier": "SSD 64GB",
        "unlocked_at": datetime.now(),
        "stories_count": 0
    }
    return jsonify({
        "success": True, 
        "message": "Registered", 
        "tier": "SSD 64GB",
        "ip": WEB_URL
    })

# -----------------------------------------------------------------------------
# Telegram Bot Core Integration
# -----------------------------------------------------------------------------
def run_telegram_bot():
    token = os.environ.get("TELEGRAM_BOT_TOKEN") or "8916174837:AAHpB-2jdLkjknXmWQXAvtkeZZ4SYAK8j8c"
    if not token:
        print("[!] Warning: TELEGRAM_BOT_TOKEN environment variable is not set. Bot thread idle.")
        return
        
    if not telebot:
        return
        
    bot = telebot.TeleBot(token)
    print(f"[*] Starting Telegram Bot connected to local Stories Server...")

    @bot.message_handler(commands=['start'])
    def send_welcome(message):
        chat_id = message.chat.id
        TELEGRAM_SESSIONS[chat_id] = {"step": "USERNAME", "username": None, "password": None}
        
        welcome_text = (
            "👋 Welcome to the Stories Server Bot!\n\n"
            "To get started, please enter a **username** to register or sign-in to your Stories Server:"
        )
        bot.send_message(chat_id, welcome_text, parse_mode="Markdown")

    @bot.message_handler(commands=['status'])
    def show_status(message):
        chat_id = message.chat.id
        # Search if we have a registered username linked to Telegram sessions
        username = None
        for s_chat_id, s_data in TELEGRAM_SESSIONS.items():
            if s_chat_id == chat_id and s_data.get("username"):
                username = s_data["username"]
                break
                
        if not username:
            bot.send_message(chat_id, "❌ Please sign up or sign in first using /start.")
            return
            
        user_info = USERS_DB.get(username)
        if not user_info:
            bot.send_message(chat_id, "❌ User info not found. Please re-register with /start.")
            return
            
        tier = user_info["tier"]
        size = TIERS[tier]["size"]
        status_msg = (
            "📊 **Stories Server Status**\n"
            f"━━━━━━━━━━━━━━━━━━\n"
            f"👤 **Account:** {username}\n"
            f"💾 **Current Tier:** {tier} ({size})\n"
            f"📈 **Active IP / Link:** {WEB_URL}\n"
            f"📂 **Stories Saved:** {user_info['stories_count']}\n"
            f"━━━━━━━━━━━━━━━━━━\n"
            "💡 Enter any unlock code to upgrade your storage immediately!"
        )
        bot.send_message(chat_id, status_msg, parse_mode="Markdown")

    @bot.message_handler(commands=['files', 'fileslist'])
    def handle_files_commands(message):
        chat_id = message.chat.id
        
        # Verify authenticated session
        session_data = TELEGRAM_SESSIONS.get(chat_id)
        if not session_data or session_data.get("step") != "AUTHENTICATED":
            bot.send_message(chat_id, "❌ You must be signed in to view files. Use /start to authenticate first.")
            return
            
        username = session_data["username"]
        user_info = USERS_DB.get(username)
        if not user_info:
            bot.send_message(chat_id, "❌ User info not found.")
            return
            
        files = user_info.get("files", [])
        
        if message.text.startswith('/fileslist'):
            if not files:
                bot.send_message(chat_id, "📂 No files stored yet. Simply drag-and-drop or upload a file in this chat!")
                return
                
            response = "📋 <b>Your Secure SSD Files</b>\n━━━━━━━━━━━━━━━━━━━━━━\n"
            for f in files:
                # Provide a web download URL
                download_url = f"{WEB_URL}/download/{f['file_id']}"
                safe_name = f['original_name'].replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                response += f"• <b>{safe_name}</b> ({f['size_kb']} KB)\n  └─ 🔗 <a href='{download_url}'>Download Link</a>\n\n"
            response += f"🌐 Access Web Dashboard: <a href='{WEB_URL}/fileslist'>Web Dashboard</a>"
            bot.send_message(chat_id, response, parse_mode="HTML", disable_web_page_preview=True)
        else:
            bot.send_message(chat_id, "📁 <b>Document & Notes Storage</b>\n━━━━━━━━━━━━━━━━━━━━━━\nSimply drag-and-drop or send any document, note, photo, audio, or video in this chat to save it directly to your Stories Server SSD node!", parse_mode="HTML")

    @bot.message_handler(content_types=['document', 'photo', 'audio', 'video'])
    def handle_incoming_file(message):
        chat_id = message.chat.id
        
        # Verify authenticated session
        session_data = TELEGRAM_SESSIONS.get(chat_id)
        if not session_data or session_data.get("step") != "AUTHENTICATED":
            bot.send_message(chat_id, "❌ You must be signed in to upload files. Use /start to authenticate first.")
            return
            
        username = session_data["username"]
        user_info = USERS_DB.get(username)
        if not user_info:
            bot.send_message(chat_id, "❌ User info not found. Please re-register with /start.")
            return
            
        if "files" not in user_info:
            user_info["files"] = []
            
        try:
            # We determine the file ID and file name depending on content type
            file_obj = None
            orig_filename = "document"
            
            if message.content_type == 'document':
                file_obj = message.document
                orig_filename = file_obj.file_name or "document"
            elif message.content_type == 'photo':
                # Photo is a list, get the largest one
                file_obj = message.photo[-1]
                orig_filename = f"photo_{file_obj.file_id[:8]}.jpg"
            elif message.content_type == 'audio':
                file_obj = message.audio
                orig_filename = file_obj.file_name or f"audio_{file_obj.file_id[:8]}.mp3"
            elif message.content_type == 'video':
                file_obj = message.video
                orig_filename = f"video_{file_obj.file_id[:8]}.mp4"
                
            if not file_obj:
                bot.send_message(chat_id, "❌ Unsupported attachment format.")
                return
                
            bot.send_message(chat_id, "⏳ Downloading and securing your file onto our SSD Nodes...")
            
            file_info = bot.get_file(file_obj.file_id)
            downloaded_file = bot.download_file(file_info.file_path)
            
            # Secure file name and save to local disk
            safe_name = secure_filename(orig_filename)
            unique_filename = f"{uuid.uuid4().hex}_{safe_name}"
            file_path = os.path.join(UPLOAD_FOLDER, unique_filename)
            
            with open(file_path, 'wb') as f:
                f.write(downloaded_file)
                
            file_size_kb = round(os.path.getsize(file_path) / 1024, 2)
            
            file_entry = {
                "file_id": uuid.uuid4().hex[:8],
                "filename": unique_filename,
                "original_name": safe_name,
                "size_kb": file_size_kb,
                "uploaded_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            }
            user_info["files"].append(file_entry)
            user_info["stories_count"] = len(user_info["files"])
            
            safe_name_html = safe_name.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            success_msg = (
                f"✅ <b>FILE SECURED SUCCESSFULLY!</b>\n"
                f"━━━━━━━━━━━━━━━━━━━━━━━━━━\n"
                f"📄 Name: <code>{safe_name_html}</code>\n"
                f"⚖️ Size: <code>{file_size_kb} KB</code>\n"
                f"🌐 Access Web Portal: <a href='{WEB_URL}/fileslist'>Web Portal</a>\n"
                f"━━━━━━━━━━━━━━━━━━━━━━━━━━"
            )
            bot.send_message(chat_id, success_msg, parse_mode="HTML")
            
        except Exception as e:
            bot.send_message(chat_id, f"❌ Failed to secure file: {str(e)}")

    @bot.message_handler(func=lambda message: True)
    def handle_text(message):
        chat_id = message.chat.id
        text = message.text.strip()
        
        session_data = TELEGRAM_SESSIONS.get(chat_id)
        if not session_data:
            # Check if this is an unlock code sent globally
            matched_tier = None
            for tier_name, tier_data in TIERS.items():
                if "code" in tier_data and tier_data["code"] == text:
                    matched_tier = tier_name
                    break
            if matched_tier:
                bot.send_message(chat_id, f"🔑 Valid unlock code detected! Register/start first to apply it to an active account.")
                return
                
            bot.send_message(chat_id, "Send /start to register or authenticate.")
            return

        step = session_data["step"]
        
        if step == "USERNAME":
            session_data["username"] = text
            session_data["step"] = "PASSWORD"
            bot.send_message(chat_id, f"🔑 Username set to: `{text}`\nNow, please enter your **password**:", parse_mode="Markdown")
            
        elif step == "PASSWORD":
            username = session_data["username"]
            password = text
            session_data["password"] = password
            session_data["step"] = "AUTHENTICATED"
            
            # Autogenerate or sign in inside our database
            is_new_user = username not in USERS_DB
            if is_new_user:
                USERS_DB[username] = {
                    "password": password,
                    "tier": "SSD 64GB",
                    "unlocked_at": datetime.now(),
                    "stories_count": 0
                }
                msg = (
                    f"🎉 **Registration Complete!**\n"
                    f"Your account `{username}` has been successfully created.\n\n"
                    f"🎁 **Storage Tier:** SSD 64GB (Lifetime Free) activated.\n"
                    f"🌐 **Browser Access URL:** {WEB_URL}\n\n"
                    f"Use /status to review your metrics at any time.\n"
                    f"Send an unlock code now to instantly upgrade your SSD storage size!"
                )
            else:
                if USERS_DB[username]["password"] == password:
                    msg = (
                        f"✅ **Welcome Back!**\n"
                        f"Successfully logged in as `{username}`.\n\n"
                        f"💾 **Storage Tier:** {USERS_DB[username]['tier']}\n"
                        f"🌐 **Browser Access URL:** {WEB_URL}"
                    )
                else:
                    bot.send_message(chat_id, "❌ Incorrect password for this username. Let's restart. Please enter a username:")
                    session_data["step"] = "USERNAME"
                    return
            
            bot.send_message(chat_id, msg, parse_mode="Markdown")
            
        elif step == "AUTHENTICATED":
            # Check for unlock code
            matched_tier = None
            for tier_name, tier_data in TIERS.items():
                if "code" in tier_data and tier_data["code"] == text:
                    matched_tier = tier_name
                    break
                    
            if matched_tier:
                username = session_data["username"]
                USERS_DB[username]["tier"] = matched_tier
                size = TIERS[matched_tier]["size"]
                
                upgrade_msg = (
                    f"⚡ **STORAGE UPGRADE SUCCESSFUL!** ⚡\n"
                    f"━━━━━━━━━━━━━━━━━━━━━━━━━━\n"
                    f"🔓 Code matched: `{text}`\n"
                    f"📊 New Tier: **{matched_tier}**\n"
                    f"📈 Active Storage Size: **{size}**\n"
                    f"🌐 Access URL: {WEB_URL}\n"
                    f"━━━━━━━━━━━━━━━━━━━━━━━━━━"
                )
                bot.send_message(chat_id, upgrade_msg, parse_mode="Markdown")
            else:
                bot.send_message(chat_id, "💡 Input not recognized. Send /status to see your account info, or send a valid unlock code to upgrade.")

    # Start bot polling loop
    bot.infinity_polling()

# -----------------------------------------------------------------------------
# Main Execution Entrypoint
# -----------------------------------------------------------------------------
if __name__ == "__main__":
    print("=" * 60)
    print("           STORIES SERVER TELEGRAM & FLASK DAEMON")
    print("=" * 60)
    print(f"[*] Starting local server on http://{HOST}:{PORT}")
    print(f"[*] Connect via any web browser: {WEB_URL}")
    print("=" * 60)
    
    # Spawn Telegram Bot thread with configured token
    bot_thread = threading.Thread(target=run_telegram_bot, daemon=True)
    bot_thread.start()
        
    # Start web dashboard
    try:
        app.run(host=HOST, port=PORT, debug=False)
    except KeyboardInterrupt:
        print("\n[*] Shutting down Stories Server...")
        sys.exit(0)

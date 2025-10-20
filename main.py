from fastapi import FastAPI, HTTPException, Depends, Request, Form
from fastapi.responses import RedirectResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware
import httpx
import os
import base64
import email.mime.text
from dotenv import load_dotenv
from authlib.integrations.httpx_client import AsyncOAuth2Client
from authlib.integrations.starlette_client import OAuth
import json

load_dotenv()

app = FastAPI()

# Add session middleware
app.add_middleware(
    SessionMiddleware, secret_key=os.getenv("SECRET_KEY", "your-secret-key-change-this")
)

oauth = OAuth()

# Google OAuth Configuration
oauth.register(
    name="google",
    client_id=os.getenv("GOOGLE_CLIENT_ID"),
    client_secret=os.getenv("GOOGLE_CLIENT_SECRET"),
    server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
    client_kwargs={"scope": "openid email profile https://www.googleapis.com/auth/gmail.send"},
)

# X (Twitter) OAuth 1.0a Configuration
oauth.register(
    name="x",
    client_id=os.getenv("X_API_KEY"),
    client_secret=os.getenv("X_API_SECRET"),
    request_token_url="https://api.twitter.com/oauth/request_token",
    request_token_params={
        "oauth_callback": os.getenv(
            "X_OAUTH_CALLBACK_URL", "http://localhost:5000/auth/x/callback"
        )
    },
    access_token_url="https://api.twitter.com/oauth/access_token",
    authorize_url="https://twitter.com/oauth/authenticate",
    api_base_url="https://api.twitter.com/1.1/",
)

# Simple in-memory storage (replace with database in production)
users_db = {}

# HTML Templates
LOGIN_PAGE = """
<!DOCTYPE html>
<html>
<head>
    <title>OAuth Login</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 600px; margin: 100px auto; }
        .container { text-align: center; }
        .button { 
            display: inline-block; 
            padding: 10px 20px; 
            margin: 10px; 
            background-color: #4285F4; 
            color: white; 
            text-decoration: none; 
            border-radius: 5px;
            cursor: pointer;
        }
        .button.x { background-color: #1DA1F2; }
    </style>
</head>
<body>
    <div class="container">
        <h1>Sales Outreach Platform</h1>
        <p>Login with your preferred platform</p>
        <a href="/auth/google" class="button">Login with Google</a>
        <a href="/auth/x" class="button x">Login with X</a>
    </div>
</body>
</html>
"""

DASHBOARD_PAGE = """
<!DOCTYPE html>
<html>
<head>
    <title>Dashboard</title>
    <style>
        body {{ font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; }}
        .container {{ border: 1px solid #ddd; padding: 20px; border-radius: 5px; }}
        .user-info {{ background-color: #f9f9f9; padding: 15px; margin: 10px 0; border-radius: 3px; }}
        .button {{ 
            display: inline-block; 
            padding: 10px 15px; 
            margin: 5px; 
            background-color: #4285F4; 
            color: white; 
            text-decoration: none; 
            border-radius: 5px;
            cursor: pointer;
            border: none;
        }}
        .button.logout {{ background-color: #DC3545; }}
    </style>
</head>
<body>
    <div class="container">
        <h1>Welcome, {user_name}!</h1>
        <div class="user-info">
            <h3>User Information</h3>
            <p><strong>Email:</strong> {email}</p>
            <p><strong>Provider:</strong> {provider}</p>
            <p><strong>User ID:</strong> {user_id}</p>
        </div>
        
        {x_credentials_html}
        
        <div class="user-info">
            <h3>Send Email</h3>
            <p style="font-size: 12px; color: #666; margin-bottom: 15px;">
                <strong>Note:</strong> Emails sent via this platform may show a security warning in Gmail. 
                This is normal for API-sent emails and doesn't affect delivery.
            </p>
            <form action="/api/send-email" method="post" id="emailForm">
                <div style="margin-bottom: 10px;">
                    <label for="to_email" style="display: block; margin-bottom: 5px; font-weight: bold;">To:</label>
                    <input type="email" id="to_email" name="to_email" required 
                           style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 3px;">
                </div>
                <div style="margin-bottom: 10px;">
                    <label for="subject" style="display: block; margin-bottom: 5px; font-weight: bold;">Subject:</label>
                    <input type="text" id="subject" name="subject" required 
                           style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 3px;">
                </div>
                <div style="margin-bottom: 15px;">
                    <label for="body" style="display: block; margin-bottom: 5px; font-weight: bold;">Message:</label>
                    <textarea id="body" name="body" rows="5" required 
                              style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 3px; resize: vertical;"></textarea>
                </div>
                <div style="margin-bottom: 15px;">
                    <label style="display: block; margin-bottom: 5px; font-weight: bold;">Email Type:</label>
                    <select id="emailType" style="padding: 8px; border: 1px solid #ddd; border-radius: 3px;">
                        <option value="standard">Standard Email</option>
                        <option value="professional">Professional Email (Better Deliverability)</option>
                    </select>
                </div>
                <button type="submit" class="button" style="background-color: #28a745;">Send Email</button>
            </form>
            <div id="emailResult" style="margin-top: 10px; padding: 10px; border-radius: 3px; display: none;"></div>
        </div>
        
        <div>
            <a href="/auth/google" class="button">Connect Google</a>
            <a href="/auth/x" class="button">Connect X</a>
            <a href="/logout" class="button logout">Logout</a>
        </div>
    </div>
    
    <script>
        document.getElementById('emailForm').addEventListener('submit', async function(e) {{
            e.preventDefault();
            
            const formData = new FormData(this);
            const resultDiv = document.getElementById('emailResult');
            const emailType = document.getElementById('emailType').value;
            
            // Choose endpoint based on email type
            const endpoint = emailType === 'professional' ? '/api/send-email-professional' : '/api/send-email';
            
            try {{
                const response = await fetch(endpoint, {{
                    method: 'POST',
                    body: formData
                }});
                
                const result = await response.json();
                
                if (response.ok) {{
                    resultDiv.style.display = 'block';
                    resultDiv.style.backgroundColor = '#d4edda';
                    resultDiv.style.color = '#155724';
                    resultDiv.style.border = '1px solid #c3e6cb';
                    resultDiv.textContent = '✅ ' + result.message;
                    this.reset();
                }} else {{
                    resultDiv.style.display = 'block';
                    resultDiv.style.backgroundColor = '#f8d7da';
                    resultDiv.style.color = '#721c24';
                    resultDiv.style.border = '1px solid #f5c6cb';
                    resultDiv.textContent = '❌ Error: ' + result.detail;
                }}
            }} catch (error) {{
                resultDiv.style.display = 'block';
                resultDiv.style.backgroundColor = '#f8d7da';
                resultDiv.style.color = '#721c24';
                resultDiv.style.border = '1px solid #f5c6cb';
                resultDiv.textContent = '❌ Error: ' + error.message;
            }}
        }});
    </script>
</body>
</html>
"""


def get_current_user(request: Request):
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user_id


@app.get("/")
async def index(request: Request):
    if "user_id" in request.session:
        return RedirectResponse(url="/dashboard")
    return RedirectResponse(url="/login")


@app.get("/login")
async def login():
    return HTMLResponse(LOGIN_PAGE)


@app.get("/auth/google")
async def auth_google(request: Request):
    redirect_uri = os.getenv(
        "GOOGLE_OAUTH_CALLBACK_URL", "http://localhost:5000/oauth2callback"
    )
    print(f"DEBUG: Using redirect_uri: {redirect_uri}")
    print(f"DEBUG: Google OAuth client_id: {os.getenv('GOOGLE_CLIENT_ID')}")
    print(f"DEBUG: Google OAuth client_secret: {'SET' if os.getenv('GOOGLE_CLIENT_SECRET') else 'NOT SET'}")
    return await oauth.google.authorize_redirect(request, redirect_uri)


@app.get("/oauth2callback")
async def auth_google_callback(request: Request):
    print(f"DEBUG: OAuth callback called with URL: {request.url}")
    print(f"DEBUG: Query params: {dict(request.query_params)}")
    print(f"DEBUG: Session data: {dict(request.session)}")
    try:
        token = await oauth.google.authorize_access_token(request)
        print(f"DEBUG: Token received: {token}")
        user_info = token.get("userinfo")
        print(f"DEBUG: User info: {user_info}")

        if user_info:
            user_id = user_info.get("sub")

            # Store user data
            users_db[user_id] = {
                "name": user_info.get("name"),
                "email": user_info.get("email"),
                "picture": user_info.get("picture"),
                "provider": "google",
                "oauth_token": token,
            }

            # Set session
            request.session["user_id"] = user_id
            request.session["user_name"] = user_info.get("name")
            request.session["email"] = user_info.get("email")
            request.session["provider"] = "google"

            return RedirectResponse(url="/dashboard")
    except Exception as e:
        print(f"DEBUG: OAuth callback error: {str(e)}")
        print(f"DEBUG: Error type: {type(e)}")
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/auth/x")
async def auth_x(request: Request):
    try:
        redirect_uri = os.getenv(
            "X_OAUTH_CALLBACK_URL", "http://localhost:5000/auth/x/callback"
        )
        return await oauth.x.authorize_redirect(request, redirect_uri)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/auth/x/callback")
async def auth_x_callback(request: Request):
    try:
        token = await oauth.x.authorize_access_token(request)

        # Get user info from X using the token
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                "https://api.twitter.com/1.1/account/verify_credentials.json?include_email=true",
                headers={
                    "Authorization": f'OAuth oauth_consumer_key="{os.getenv("X_API_KEY")}", oauth_token="{token.get("access_token")}"'
                },
            )
            user_info = resp.json()

        user_id = user_info.get("id_str")

        # Store X credentials
        if "user_id" in request.session:
            # User already logged in, add X credentials
            if request.session["user_id"] in users_db:
                users_db[request.session["user_id"]]["x_credentials"] = {
                    "access_token": token.get("access_token"),
                    "access_token_secret": token.get("access_token_secret"),
                    "username": user_info.get("screen_name"),
                    "user_id": user_id,
                    "name": user_info.get("name"),
                }
                request.session["x_connected"] = True
        else:
            # New X login
            users_db[user_id] = {
                "name": user_info.get("name"),
                "email": user_info.get("email"),
                "provider": "x",
                "x_credentials": {
                    "access_token": token.get("access_token"),
                    "access_token_secret": token.get("access_token_secret"),
                    "username": user_info.get("screen_name"),
                    "user_id": user_id,
                },
            }

            request.session["user_id"] = user_id
            request.session["user_name"] = user_info.get("name")
            request.session["email"] = user_info.get("email")
            request.session["provider"] = "x"

        return RedirectResponse(url="/dashboard")

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/dashboard")
async def dashboard(request: Request, user_id: str = Depends(get_current_user)):
    user = users_db.get(user_id, {})
    x_credentials = user.get("x_credentials")

    x_credentials_html = ""
    if x_credentials:
        x_credentials_html = f"""
        <div class="user-info">
            <h3>X Credentials</h3>
            <p><strong>X Username:</strong> {x_credentials.get("username")}</p>
            <p><strong>X User ID:</strong> {x_credentials.get("user_id")}</p>
            <p><strong>Connected:</strong> Yes</p>
        </div>
        """

    html_content = DASHBOARD_PAGE.format(
        user_name=request.session.get("user_name"),
        email=request.session.get("email"),
        provider=request.session.get("provider"),
        user_id=user_id,
        x_credentials_html=x_credentials_html,
    )

    return HTMLResponse(html_content)


@app.get("/api/user")
async def get_user(user_id: str = Depends(get_current_user)):
    user = users_db.get(user_id, {})

    return {
        "user_id": user_id,
        "name": user.get("name"),
        "email": user.get("email"),
        "provider": user.get("provider"),
        "has_x_credentials": "x_credentials" in user,
        "x_username": user.get("x_credentials", {}).get("username"),
    }


@app.get("/logout")
async def logout(request: Request):
    request.session.clear()
    return RedirectResponse(url="/login")


@app.post("/api/send-email")
async def send_email(
    request: Request,
    to_email: str = Form(...),
    subject: str = Form(...),
    body: str = Form(...),
    user_id: str = Depends(get_current_user)
):
    """Send email using Gmail API"""
    try:
        user = users_db.get(user_id, {})
        oauth_token = user.get("oauth_token", {})
        access_token = oauth_token.get("access_token")
        
        if not access_token:
            raise HTTPException(status_code=400, detail="No Google OAuth token found")
        
        # Create email message with professional headers
        message = email.mime.text.MIMEText(body, 'plain', 'utf-8')
        message['to'] = to_email
        message['subject'] = subject
        
        # Use the authenticated user's email as sender
        sender_email = user.get("email", "noreply@example.com")
        sender_name = user.get("name", "Sales Outreach")
        message['from'] = f"{sender_name} <{sender_email}>"
        message['reply-to'] = sender_email
        
        # Professional headers to improve deliverability
        message['X-Mailer'] = 'Sales Outreach Platform v1.0'
        message['X-Priority'] = '3'
        message['X-MSMail-Priority'] = 'Normal'
        message['X-Report-Abuse'] = f'Please report abuse to abuse@{sender_email.split("@")[1]}'
        
        # Add message ID for tracking
        import uuid
        message['Message-ID'] = f"<{uuid.uuid4()}@{sender_email.split('@')[1]}>"
        
        # Add proper content type
        message['Content-Type'] = 'text/plain; charset=utf-8'
        message['Content-Transfer-Encoding'] = 'quoted-printable'
        
        # Encode message
        raw_message = base64.urlsafe_b64encode(message.as_bytes()).decode('utf-8')
        
        # Send email via Gmail API
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                headers={
                    "Authorization": f"Bearer {access_token}",
                    "Content-Type": "application/json"
                },
                json={
                    "raw": raw_message
                }
            )
            
            if response.status_code == 200:
                return {"status": "success", "message": "Email sent successfully"}
            else:
                error_detail = response.text
                raise HTTPException(status_code=response.status_code, detail=f"Gmail API error: {error_detail}")
                
    except Exception as e:
        print(f"DEBUG: Email sending error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")


@app.post("/api/send-email-professional")
async def send_email_professional(
    request: Request,
    to_email: str = Form(...),
    subject: str = Form(...),
    body: str = Form(...),
    user_id: str = Depends(get_current_user)
):
    """Send email using professional approach with better deliverability"""
    try:
        user = users_db.get(user_id, {})
        oauth_token = user.get("oauth_token", {})
        access_token = oauth_token.get("access_token")
        
        if not access_token:
            raise HTTPException(status_code=400, detail="No Google OAuth token found")
        
        # Create a more professional email structure
        sender_email = user.get("email", "noreply@example.com")
        sender_name = user.get("name", "Sales Outreach")
        
        # Create multipart message for better formatting
        from email.mime.multipart import MIMEMultipart
        from email.mime.text import MIMEText
        
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From'] = f"{sender_name} <{sender_email}>"
        msg['To'] = to_email
        msg['Reply-To'] = sender_email
        
        # Add professional headers
        msg['X-Mailer'] = 'Professional Email Service v1.0'
        msg['X-Priority'] = '3'
        msg['X-MSMail-Priority'] = 'Normal'
        msg['X-Report-Abuse'] = f'Please report abuse to abuse@{sender_email.split("@")[1]}'
        
        # Add message ID
        import uuid
        msg['Message-ID'] = f"<{uuid.uuid4()}@{sender_email.split('@')[1]}>"
        
        # Create both plain text and HTML versions
        text_content = body
        html_content = f"""
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="white-space: pre-wrap;">{body}</div>
                <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;">
                <p style="font-size: 12px; color: #666;">
                    This email was sent from {sender_name} via Sales Outreach Platform.
                    <br>If you have any questions, please reply directly to this email.
                </p>
            </div>
        </body>
        </html>
        """
        
        # Attach both versions
        part1 = MIMEText(text_content, 'plain', 'utf-8')
        part2 = MIMEText(html_content, 'html', 'utf-8')
        
        msg.attach(part1)
        msg.attach(part2)
        
        # Encode message
        raw_message = base64.urlsafe_b64encode(msg.as_bytes()).decode('utf-8')
        
        # Send email via Gmail API
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                headers={
                    "Authorization": f"Bearer {access_token}",
                    "Content-Type": "application/json"
                },
                json={
                    "raw": raw_message
                }
            )
            
            if response.status_code == 200:
                return {"status": "success", "message": "Professional email sent successfully"}
            else:
                error_detail = response.text
                raise HTTPException(status_code=response.status_code, detail=f"Gmail API error: {error_detail}")
                
    except Exception as e:
        print(f"DEBUG: Professional email sending error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to send professional email: {str(e)}")


@app.get("/health")
async def health():
    return {"status": "ok"}

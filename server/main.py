from fastapi import FastAPI, HTTPException, Depends, Request, Form
from fastapi.responses import RedirectResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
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

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Frontend dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
    client_kwargs={
        "scope": "openid email profile https://www.googleapis.com/auth/gmail.send"
    },
)

# Simple in-memory storage (replace with database in production)
users_db = {}

# No HTML templates - frontend handles all UI


def get_current_user(request: Request):
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user_id


@app.get("/")
async def index():
    return {"message": "Sales Outreach API", "status": "running"}


@app.get("/api/auth/status")
async def auth_status(request: Request):
    """Check if user is authenticated"""
    user_id = request.session.get("user_id")
    if not user_id:
        return {"authenticated": False}
    
    user = users_db.get(user_id, {})
    return {
        "authenticated": True,
        "user": {
            "user_id": user_id,
            "name": user.get("name"),
            "email": user.get("email"),
            "provider": user.get("provider"),
        }
    }


@app.get("/auth/google")
async def auth_google(request: Request):
    # Store the frontend URL in session so we can retrieve it after OAuth callback
    frontend_url = request.query_params.get("frontend_url", "http://localhost:3000")
    request.session["frontend_url"] = frontend_url
    
    redirect_uri = os.getenv(
        "GOOGLE_OAUTH_CALLBACK_URL", "http://localhost:5000/oauth2callback"
    )
    print(f"DEBUG: Using redirect_uri: {redirect_uri}")
    print(f"DEBUG: Frontend URL stored in session: {frontend_url}")
    print(f"DEBUG: Google OAuth client_id: {os.getenv('GOOGLE_CLIENT_ID')}")
    print(
        f"DEBUG: Google OAuth client_secret: {'SET' if os.getenv('GOOGLE_CLIENT_SECRET') else 'NOT SET'}"
    )
    return await oauth.google.authorize_redirect(request, redirect_uri)


@app.get("/oauth2callback")
async def auth_google_callback(request: Request):
    print(f"DEBUG: OAuth callback called with URL: {request.url}")
    print(f"DEBUG: Query params: {dict(request.query_params)}")
    print(f"DEBUG: Session data: {dict(request.session)}")
    
    # Get the frontend URL from session (stored during initial auth request)
    frontend_url = request.session.get("frontend_url", "http://localhost:3000")
    print(f"DEBUG: Frontend URL from session: {frontend_url}")
    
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

            # Redirect back to frontend
            return RedirectResponse(url=frontend_url, status_code=302)
    except Exception as e:
        print(f"DEBUG: OAuth callback error: {str(e)}")
        print(f"DEBUG: Error type: {type(e)}")
        # Redirect to frontend with error message
        error_url = f"{frontend_url}?error={str(e)}"
        return RedirectResponse(url=error_url, status_code=302)


# Dashboard removed - handled by frontend


@app.get("/api/user")
async def get_user(user_id: str = Depends(get_current_user)):
    user = users_db.get(user_id, {})

    return {
        "user_id": user_id,
        "name": user.get("name"),
        "email": user.get("email"),
        "provider": user.get("provider"),
    }


@app.post("/api/logout")
async def logout(request: Request):
    request.session.clear()
    return {"message": "Logged out successfully"}


@app.post("/api/send-email")
async def send_email(
    request: Request,
    to_email: str = Form(...),
    subject: str = Form(...),
    body: str = Form(...),
    user_id: str = Depends(get_current_user),
):
    """Send email using Gmail API"""
    try:
        user = users_db.get(user_id, {})
        oauth_token = user.get("oauth_token", {})
        access_token = oauth_token.get("access_token")

        if not access_token:
            raise HTTPException(status_code=400, detail="No Google OAuth token found")

        # Create email message with professional headers
        message = email.mime.text.MIMEText(body, "plain", "utf-8")
        message["to"] = to_email
        message["subject"] = subject

        # Use the authenticated user's email as sender
        sender_email = user.get("email", "noreply@example.com")
        sender_name = user.get("name", "Sales Outreach")
        message["from"] = f"{sender_name} <{sender_email}>"
        message["reply-to"] = sender_email

        # Professional headers to improve deliverability
        message["X-Mailer"] = "Sales Outreach Platform v1.0"
        message["X-Priority"] = "3"
        message["X-MSMail-Priority"] = "Normal"
        message["X-Report-Abuse"] = (
            f"Please report abuse to abuse@{sender_email.split('@')[1]}"
        )

        # Add message ID for tracking
        import uuid

        message["Message-ID"] = f"<{uuid.uuid4()}@{sender_email.split('@')[1]}>"

        # Add proper content type
        message["Content-Type"] = "text/plain; charset=utf-8"
        message["Content-Transfer-Encoding"] = "quoted-printable"

        # Encode message
        raw_message = base64.urlsafe_b64encode(message.as_bytes()).decode("utf-8")

        # Send email via Gmail API
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                headers={
                    "Authorization": f"Bearer {access_token}",
                    "Content-Type": "application/json",
                },
                json={"raw": raw_message},
            )

            if response.status_code == 200:
                return {"status": "success", "message": "Email sent successfully"}
            else:
                error_detail = response.text
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Gmail API error: {error_detail}",
                )

    except Exception as e:
        print(f"DEBUG: Email sending error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")


@app.post("/api/send-email-professional")
async def send_email_professional(
    request: Request,
    to_email: str = Form(...),
    subject: str = Form(...),
    body: str = Form(...),
    user_id: str = Depends(get_current_user),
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

        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"{sender_name} <{sender_email}>"
        msg["To"] = to_email
        msg["Reply-To"] = sender_email

        # Add professional headers
        msg["X-Mailer"] = "Professional Email Service v1.0"
        msg["X-Priority"] = "3"
        msg["X-MSMail-Priority"] = "Normal"
        msg["X-Report-Abuse"] = (
            f"Please report abuse to abuse@{sender_email.split('@')[1]}"
        )

        # Add message ID
        import uuid

        msg["Message-ID"] = f"<{uuid.uuid4()}@{sender_email.split('@')[1]}>"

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
        part1 = MIMEText(text_content, "plain", "utf-8")
        part2 = MIMEText(html_content, "html", "utf-8")

        msg.attach(part1)
        msg.attach(part2)

        # Encode message
        raw_message = base64.urlsafe_b64encode(msg.as_bytes()).decode("utf-8")

        # Send email via Gmail API
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                headers={
                    "Authorization": f"Bearer {access_token}",
                    "Content-Type": "application/json",
                },
                json={"raw": raw_message},
            )

            if response.status_code == 200:
                return {
                    "status": "success",
                    "message": "Professional email sent successfully",
                }
            else:
                error_detail = response.text
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Gmail API error: {error_detail}",
                )

    except Exception as e:
        print(f"DEBUG: Professional email sending error: {str(e)}")
        raise HTTPException(
            status_code=500, detail=f"Failed to send professional email: {str(e)}"
        )


@app.get("/health")
async def health():
    return {"status": "ok"}

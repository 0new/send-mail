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
            "profile_name": user.get("profile_name"),
            "profile_description": user.get("profile_description"),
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
        "profile_name": user.get("profile_name"),
        "profile_description": user.get("profile_description"),
    }


@app.post("/api/user/profile")
async def update_user_profile(
    request: Request,
    profile_name: str = Form(...),
    profile_description: str = Form(...),
    user_id: str = Depends(get_current_user),
):
    """Update user profile information"""
    user = users_db.get(user_id, {})
    
    # Update profile information
    user["profile_name"] = profile_name
    user["profile_description"] = profile_description
    
    users_db[user_id] = user
    
    return {
        "success": True,
        "message": "Profile updated successfully",
        "profile": {
            "profile_name": profile_name,
            "profile_description": profile_description,
        }
    }


@app.get("/api/user/profile")
async def get_user_profile(user_id: str = Depends(get_current_user)):
    """Get user profile information"""
    user = users_db.get(user_id, {})
    
    return {
        "profile_name": user.get("profile_name", user.get("name", "")),
        "profile_description": user.get("profile_description", ""),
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

        # Professional headers to improve deliverability and prevent spam flagging
        import uuid
        from email.utils import formatdate
        
        # MIME version (standard)
        message["MIME-Version"] = "1.0"
        
        # Date header (RFC 2822 compliant)
        message["Date"] = formatdate(localtime=True)
        
        # Message ID for tracking and threading
        domain = sender_email.split('@')[1] if '@' in sender_email else "example.com"
        message["Message-ID"] = f"<{uuid.uuid4()}@{domain}>"
        
        # Mailer identification
        message["X-Mailer"] = "sbl.so v1.0"
        message["User-Agent"] = "sbl.so Email Client 1.0"
        
        # Priority headers
        message["X-Priority"] = "3"
        message["Priority"] = "normal"
        message["Importance"] = "normal"
        message["X-MSMail-Priority"] = "Normal"
        
        # Anti-spam headers
        message["Precedence"] = "bulk"
        message["X-Auto-Response-Suppress"] = "OOF, AutoReply"
        
        # Abuse reporting
        message["X-Report-Abuse"] = f"Please report abuse to abuse@{domain}"
        message["List-Unsubscribe"] = f"<mailto:unsubscribe@{domain}>"
        
        # Content headers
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
        import uuid
        from email.utils import formatdate

        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"{sender_name} <{sender_email}>"
        msg["To"] = to_email
        msg["Reply-To"] = sender_email

        # Professional headers to improve deliverability and prevent spam flagging
        # MIME version (standard)
        msg["MIME-Version"] = "1.0"
        
        # Date header (RFC 2822 compliant)
        msg["Date"] = formatdate(localtime=True)
        
        # Message ID for tracking and threading
        domain = sender_email.split('@')[1] if '@' in sender_email else "example.com"
        msg["Message-ID"] = f"<{uuid.uuid4()}@{domain}>"
        
        # Mailer identification
        msg["X-Mailer"] = "sbl.so v1.0"
        msg["User-Agent"] = "sbl.so Email Client 1.0"
        
        # Priority headers
        msg["X-Priority"] = "3"
        msg["Priority"] = "normal"
        msg["Importance"] = "normal"
        msg["X-MSMail-Priority"] = "Normal"
        
        # Anti-spam headers
        msg["Precedence"] = "bulk"
        msg["X-Auto-Response-Suppress"] = "OOF, AutoReply"
        
        # Abuse reporting and unsubscribe
        msg["X-Report-Abuse"] = f"Please report abuse to abuse@{domain}"
        msg["List-Unsubscribe"] = f"<mailto:unsubscribe@{domain}>"

        # Create both plain text and HTML versions
        text_content = body
        html_content = f"""
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <div style="white-space: pre-wrap;">{body}</div>
                <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;">
                <p style="font-size: 12px; color: #666;">
                    You've been contacted by sbl.so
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


@app.get("/api/profiles")
async def get_profiles():
    """Get all profiles that have email addresses"""
    import json
    import os
    from pathlib import Path
    
    profiles_dir = Path("/home/ab/linkedin_automation/flow_scraper/json_data")
    profiles = []
    
    # Read all profile JSON files
    for file_path in profiles_dir.glob("*_profile.json"):
        try:
            with open(file_path, 'r') as f:
                data = json.load(f)
                
            # Check if profile has email
            person = data.get("person", {})
            emails = person.get("emails", [])
            
            if emails and len(emails) > 0:
                profile = {
                    "name": person.get("name", "Unknown"),
                    "company": person.get("company", ""),
                    "title": person.get("title", ""),
                    "email": emails[0],
                    "location": person.get("location", ""),
                    "headline": data.get("headline", ""),
                    "experience": data.get("experience", [])[:2]  # First 2 experiences
                }
                profiles.append(profile)
        except Exception as e:
            print(f"Error reading {file_path}: {str(e)}")
            continue
    
    return {"profiles": profiles}


@app.post("/api/generate-email")
async def generate_email(
    request: Request,
    name: str = Form(...),
    company: str = Form(...),
    title: str = Form(...),
    email: str = Form(...),
    category: str = Form(...),
    headline: str = Form(""),
    experience: str = Form(""),
    user_id: str = Depends(get_current_user),
):
    """Generate personalized email using Gemini API"""
    
    # Get Gemini API key from environment
    gemini_api_key = os.getenv("GEMINI_API_KEY")
    if not gemini_api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY not set in environment")
    
    # Get sender information
    user = users_db.get(user_id, {})
    sender_name = user.get("profile_name", user.get("name", ""))
    sender_description = user.get("profile_description", "")
    
    # Prepare the prompt based on category
    category_prompts = {
        "fun": """You are writing a fun, engaging, and slightly playful outreach email. 
        Use emojis sparingly, keep it casual but professional, and inject personality.
        Make it feel like a friendly conversation starter.""",
        
        "professional": """You are writing a highly professional business outreach email.
        Use formal language, focus on value proposition, and maintain a business tone.
        Be concise, clear, and respectful of their time.""",
        
        "casual": """You are writing a casual, friendly outreach email.
        Keep it conversational, warm, and approachable without being too formal.
        Strike a balance between professional and friendly."""
    }
    
    category_style = category_prompts.get(category, category_prompts["professional"])
    
    # Build sender context
    sender_context = f"Your name is {sender_name}."
    if sender_description:
        sender_context += f" {sender_description}"
    
    prompt = f"""{category_style}

{sender_context}

Write a personalized outreach email to:
- Name: {name}
- Title: {title}
- Company: {company}
- Headline: {headline}

Additional context about recipient:
{experience if experience else "No additional experience provided"}

The email should:
1. Be 3-4 paragraphs maximum
2. Reference their specific role and company
3. Have a clear call-to-action
4. Be genuine and personalized
5. Include a compelling subject line
6. Write from the perspective of {sender_name}, incorporating their background naturally

Format your response as:
Subject: [subject line]

[email body]

Do not include any greetings like "Dear" or signatures. Just the subject and body."""

    # Make raw API call to Gemini
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key={gemini_api_key}",
                json={
                    "contents": [{
                        "parts": [{
                            "text": prompt
                        }]
                    }],
                    "generationConfig": {
                        "temperature": 0.9,
                        "topK": 40,
                        "topP": 0.95,
                        "maxOutputTokens": 1024,
                    }
                },
                headers={
                    "Content-Type": "application/json"
                },
                timeout=30.0
            )
            
            if response.status_code == 200:
                result = response.json()
                
                # Extract the generated text
                try:
                    generated_text = result["candidates"][0]["content"]["parts"][0]["text"]
                    
                    # Parse subject and body
                    lines = generated_text.strip().split('\n')
                    subject = ""
                    body = []
                    
                    for i, line in enumerate(lines):
                        if line.startswith("Subject:"):
                            subject = line.replace("Subject:", "").strip()
                        elif subject and line.strip():
                            body.append(line)
                    
                    body_text = '\n'.join(body).strip()
                    
                    return {
                        "success": True,
                        "subject": subject,
                        "body": body_text,
                        "recipient_email": email,
                        "recipient_name": name,
                        "category": category
                    }
                except (KeyError, IndexError) as e:
                    raise HTTPException(
                        status_code=500,
                        detail=f"Failed to parse Gemini response: {str(e)}"
                    )
            else:
                error_detail = response.text
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Gemini API error: {error_detail}"
                )
                
        except httpx.TimeoutException:
            raise HTTPException(
                status_code=504,
                detail="Gemini API request timed out"
            )
        except Exception as e:
            print(f"DEBUG: Email generation error: {str(e)}")
            raise HTTPException(
                status_code=500,
                detail=f"Failed to generate email: {str(e)}"
            )

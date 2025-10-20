#!/bin/bash

# Sales Outreach Platform - Development Startup Script

echo "🚀 Starting Sales Outreach Platform Development Environment"
echo "=========================================================="

# Check if we're in the right directory
if [ ! -f "server/main.py" ] || [ ! -f "web/package.json" ]; then
    echo "❌ Error: Please run this script from the project root directory"
    exit 1
fi

# Function to start server
start_server() {
    echo "📡 Starting FastAPI server..."
    cd server
    if [ ! -d ".venv" ]; then
        echo "Creating Python virtual environment..."
        uv venv 
    fi
    
    source .venv/bin/activate
    uv pip install -e .
    echo "Starting server on http://localhost:5000"
    uvicorn main:app --reload --host 0.0.0.0 --port 5000 &
    SERVER_PID=$!
    cd ..
}

# Function to start frontend
start_frontend() {
    echo "🌐 Starting React frontend..."
    cd web
    if [ ! -d "node_modules" ]; then
        echo "Installing frontend dependencies..."
        bun install
    fi
    
    echo "Starting frontend on http://localhost:5173"
    bun dev &
    FRONTEND_PID=$!
    cd ..
}

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🛑 Shutting down development servers..."
    if [ ! -z "$SERVER_PID" ]; then
        kill $SERVER_PID 2>/dev/null
    fi
    if [ ! -z "$FRONTEND_PID" ]; then
        kill $FRONTEND_PID 2>/dev/null
    fi
    echo "✅ Development environment stopped"
    exit 0
}

# Set up cleanup on script exit
trap cleanup EXIT INT TERM

# Check for required environment variables
echo "🔍 Checking environment configuration..."
if [ ! -f "server/.env" ]; then
    echo "⚠️  Warning: server/.env file not found"
    echo "Please create server/.env with the following variables:"
    echo "GOOGLE_CLIENT_ID=your_google_client_id"
    echo "GOOGLE_CLIENT_SECRET=your_google_client_secret"
    echo "GOOGLE_OAUTH_CALLBACK_URL=http://localhost:5000/oauth2callback"
    echo "SECRET_KEY=your_secret_key_here"
    echo ""
fi

# Start both servers
start_server
sleep 2
start_frontend

echo ""
echo "✅ Development environment started successfully!"
echo ""
echo "📱 Frontend: http://localhost:5173"
echo "🔧 Backend API: http://localhost:5000"
echo "📚 API Docs: http://localhost:5000/docs"
echo ""
echo "Press Ctrl+C to stop both servers"
echo ""

# Wait for user interrupt
wait

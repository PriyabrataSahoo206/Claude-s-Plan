#!/bin/bash
# ReleaseShield AI Platform Initializer and Builder Script
set -e

echo "================================================="
echo "   ReleaseShield AI — Setup & Bootstrapping      "
echo "================================================="

# 1. Setup local python virtual environment
echo "[1/4] Configuring Python venv layers..."
python3 -m venv venv || { echo "Python 3 is required but not found. Skipping venv config."; }

if [ -d "venv" ]; then
    source venv/bin/activate
    echo "[2/4] Installing Python requirements..."
    pip install --upgrade pip
    pip install fastapi uvicorn pandas scikit-learn pydantic
    
    echo "[3/4] Running Machine Learning Random Forest training suite..."
    cd backend/ml
    python train.py
    cd ../..
else
    echo "Python virtual env creation skipped. Please install 'scikit-learn' and 'pandas' manually."
fi

# 2. Setup Node dependencies
echo "[4/4] Activating Client-side configurations..."
npm install

echo ""
echo "================================================="
echo "   Initialization complete!                      "
echo "   Run 'npm run dev' to spin up ReleaseShield AI!"
echo "================================================="

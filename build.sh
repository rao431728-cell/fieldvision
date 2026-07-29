#!/usr/bin/env bash
set -e

# Install Python deps
pip install -r requirements.txt

# Build React frontend
cd frontend
npm install
npm run build
cd ..

# Copy built frontend into backend/static
rm -rf backend/static
cp -r frontend/dist backend/static

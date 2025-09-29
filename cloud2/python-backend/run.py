#!/usr/bin/env python3
"""
Launcher script for the Public Welfare Scheme Tracking Platform
"""

import os
import sys
import subprocess

def install_requirements():
    """Install required Python packages"""
    req_file = os.path.join(os.path.dirname(__file__), 'requirements.txt')
    print("📦 Installing Python packages from requirements.txt ...")
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", req_file])
        print("✅ All packages installed.")
    except subprocess.CalledProcessError as e:
        print(f"❌ Failed to install packages: {e}")
        sys.exit(1)

def run_main():
    """Run the main application"""
    main_file = os.path.join(os.path.dirname(__file__), 'main.py')
    print("🚀 Running main.py ...")
    try:
        subprocess.check_call([sys.executable, main_file])
    except KeyboardInterrupt:
        print("\n👋 Shutting down the application...")
        sys.exit(0)
    except Exception as e:
        print(f"❌ Error starting application: {e}")
        sys.exit(1)

if __name__ == '__main__':
    install_requirements()
    run_main()
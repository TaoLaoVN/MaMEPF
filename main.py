"""
MaMEPF calculation API.

Usage:
    python main.py                          # production
    uvicorn backend.main:app --reload       # development (with hot-reload)
"""

import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "backend.main:app",
        host="0.0.0.0",
        port=8000,
        reload=False,
        log_level="info",
    )

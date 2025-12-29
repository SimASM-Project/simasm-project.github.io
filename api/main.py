"""
SimASM Playground API Server
FastAPI backend for executing SimASM code in the browser playground.
"""

import sys
import io
import traceback
import time
from contextlib import redirect_stdout, redirect_stderr
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Import SimASM
try:
    from simasm import api
    SIMASM_AVAILABLE = True
except ImportError:
    SIMASM_AVAILABLE = False

app = FastAPI(
    title="SimASM Playground API",
    description="Execute SimASM code for the online playground",
    version="1.0.0"
)

# CORS configuration - allow requests from GitHub Pages
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://simasm-project.github.io",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "http://localhost:5500",  # Live Server
        "http://127.0.0.1:5500",
    ],
    allow_credentials=True,
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)

# Request/Response models
class RunRequest(BaseModel):
    code: str = Field(..., description="SimASM code to execute")
    timeout: Optional[int] = Field(default=25, description="Execution timeout in seconds (max 25)")

class RunResponse(BaseModel):
    success: bool
    console_output: str
    error: Optional[str] = None
    execution_time: float

class HealthResponse(BaseModel):
    status: str
    simasm_available: bool


@app.get("/", response_model=HealthResponse)
async def health_check():
    """Health check endpoint."""
    return HealthResponse(
        status="ok",
        simasm_available=SIMASM_AVAILABLE
    )


@app.get("/api/health", response_model=HealthResponse)
async def api_health():
    """API health check endpoint."""
    return HealthResponse(
        status="ok",
        simasm_available=SIMASM_AVAILABLE
    )


@app.post("/api/run", response_model=RunResponse)
async def run_code(request: RunRequest):
    """
    Execute SimASM code and return the output.

    The code is executed with stdout/stderr captured.
    Results are returned including console output and any errors.
    """
    if not SIMASM_AVAILABLE:
        raise HTTPException(
            status_code=503,
            detail="SimASM library not available on server"
        )

    # Limit timeout to 25 seconds (Render free tier has 30s limit)
    timeout = min(request.timeout or 25, 25)

    # Capture stdout and stderr
    stdout_capture = io.StringIO()
    stderr_capture = io.StringIO()

    start_time = time.time()
    success = True
    error_msg = None

    try:
        # Create a temporary file with the code
        import tempfile
        import os

        with tempfile.NamedTemporaryFile(
            mode='w',
            suffix='.simasm',
            delete=False,
            encoding='utf-8'
        ) as f:
            f.write(request.code)
            temp_path = f.name

        try:
            # Execute with captured output
            with redirect_stdout(stdout_capture), redirect_stderr(stderr_capture):
                # Parse and run the SimASM code
                result = api.run(temp_path)

                # If result has output, print it
                if result is not None:
                    print(result)

        finally:
            # Clean up temp file
            if os.path.exists(temp_path):
                os.unlink(temp_path)

    except Exception as e:
        success = False
        error_msg = f"{type(e).__name__}: {str(e)}\n{traceback.format_exc()}"

    execution_time = time.time() - start_time

    # Combine stdout and stderr
    console_output = stdout_capture.getvalue()
    stderr_output = stderr_capture.getvalue()

    if stderr_output:
        console_output += f"\n[stderr]\n{stderr_output}"

    return RunResponse(
        success=success,
        console_output=console_output,
        error=error_msg,
        execution_time=execution_time
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

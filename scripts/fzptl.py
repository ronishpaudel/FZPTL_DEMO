import os
import subprocess
import sys
import threading
import time
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT_DIR / "backend"
FRONTEND_DIR = ROOT_DIR / "frontend"
VENV_PYTHON = BACKEND_DIR / ".venv" / "Scripts" / "python.exe"
VENV_UVICORN = BACKEND_DIR / ".venv" / "Scripts" / "uvicorn.exe"
VENV_ALEMBIC = BACKEND_DIR / ".venv" / "Scripts" / "alembic.exe"
VENV_PYTEST = BACKEND_DIR / ".venv" / "Scripts" / "pytest.exe"
NPM_BIN = "npm.cmd" if os.name == "nt" else "npm"


def _stream_output(prefix: str, pipe) -> None:
    try:
        for line in iter(pipe.readline, ""):
            if line:
                sys.stdout.write(f"[{prefix}] {line}")
                sys.stdout.flush()
    finally:
        pipe.close()


def _kill_tree(proc: subprocess.Popen[str]) -> None:
    if proc.poll() is not None:
        return
    if os.name == "nt":
        subprocess.run(
            ["taskkill", "/PID", str(proc.pid), "/T", "/F"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
    else:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()


def run_dev() -> int:
    print("Starting FZPTL dev servers...")
    print("  Backend  -> http://localhost:8000  (Docs: http://localhost:8000/docs)")
    print("  Frontend -> http://localhost:5173")
    print("Press Ctrl+C to stop both servers.\n")

    be_cmd = [
        str(VENV_UVICORN),
        "app.main:app",
        "--reload",
        "--host",
        "0.0.0.0",
        "--port",
        "8000",
    ]
    fe_cmd = [NPM_BIN, "run", "dev"]

    be_proc = subprocess.Popen(
        be_cmd,
        cwd=str(BACKEND_DIR),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )
    fe_proc = subprocess.Popen(
        fe_cmd,
        cwd=str(FRONTEND_DIR),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )

    be_thread = threading.Thread(target=_stream_output, args=("BE", be_proc.stdout), daemon=True)
    fe_thread = threading.Thread(target=_stream_output, args=("FE", fe_proc.stdout), daemon=True)
    be_thread.start()
    fe_thread.start()

    try:
        while True:
            be_code = be_proc.poll()
            fe_code = fe_proc.poll()
            if be_code is not None:
                print(f"\n[BE] exited with code {be_code}; stopping frontend...")
                return be_code
            if fe_code is not None:
                print(f"\n[FE] exited with code {fe_code}; stopping backend...")
                return fe_code
            time.sleep(0.3)
    except KeyboardInterrupt:
        print("\nStopping FZPTL dev servers...")
        return 0
    finally:
        _kill_tree(be_proc)
        _kill_tree(fe_proc)


def run_single(cmd: list[str], cwd: Path) -> int:
    try:
        return subprocess.call(cmd, cwd=str(cwd))
    except KeyboardInterrupt:
        return 0


def run_tests() -> int:
    print("==> Running backend pytest...")
    be_res = subprocess.call([str(VENV_PYTEST)], cwd=str(BACKEND_DIR))
    if be_res != 0:
        return be_res
    print("\n==> Running frontend typecheck...")
    tc_res = subprocess.call([NPM_BIN, "run", "typecheck"], cwd=str(FRONTEND_DIR))
    if tc_res != 0:
        return tc_res
    print("\n==> Running frontend build...")
    return subprocess.call([NPM_BIN, "run", "build"], cwd=str(FRONTEND_DIR))


def print_help() -> None:
    print(
        "Usage: .\\fzptl <command>\n\n"
        "Commands:\n"
        "  run dev       Start both Backend (:8000) and Frontend (:5173)\n"
        "  run backend   Start FastAPI Backend only\n"
        "  run frontend  Start React Vite Frontend only\n"
        "  migrate       Run Alembic migrations (upgrade head)\n"
        "  seed          Seed demo Admin, Customer, and sample services\n"
        "  test          Run backend pytest + frontend typecheck & build\n"
    )


def main(argv: list[str]) -> int:
    args = [a.lower() for a in argv[1:]]
    if not args or args in (["-h"], ["--help"], ["help"]):
        print_help()
        return 0

    if args == ["run", "dev"] or args == ["dev"]:
        return run_dev()
    if args == ["run", "backend"] or args == ["backend"]:
        return run_single(
            [str(VENV_UVICORN), "app.main:app", "--reload", "--host", "0.0.0.0", "--port", "8000"],
            BACKEND_DIR,
        )
    if args == ["run", "frontend"] or args == ["frontend"]:
        return run_single([NPM_BIN, "run", "dev"], FRONTEND_DIR)
    if args == ["migrate"]:
        return run_single([str(VENV_ALEMBIC), "upgrade", "head"], BACKEND_DIR)
    if args == ["seed"]:
        return run_single([str(VENV_PYTHON), "-m", "app.db.seed"], BACKEND_DIR)
    if args == ["test"]:
        return run_tests()

    print(f"Unknown command: {' '.join(argv[1:])}\n")
    print_help()
    return 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))

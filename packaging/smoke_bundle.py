#!/usr/bin/env python3
"""Verify the packaged Sentinel Python core directly over its real offline NDJSON API."""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import plistlib
from queue import Empty, Queue
import subprocess
import sys
from tempfile import TemporaryDirectory
from threading import Thread
from time import monotonic, sleep
from typing import BinaryIO


EXPECTED_COUNTS = {"instruments": 6, "holdings": 5, "theses": 6, "events": 6, "decisions": 12, "prices": 1560}
STARTUP_SECONDS = 60.0
REQUEST_SECONDS = 30.0
SHUTDOWN_SECONDS = 5.0


class SmokeFailure(RuntimeError):
    pass


def require(condition: bool, detail: str) -> None:
    if not condition:
        raise SmokeFailure(detail)


def read_messages(stream: BinaryIO, messages: Queue) -> None:
    try:
        for line in stream:
            if not line.strip():
                continue
            message = json.loads(line)
            if not isinstance(message, dict) or message.get("jsonrpc") != "2.0":
                raise SmokeFailure("core emitted an invalid JSON-RPC envelope")
            messages.put(message)
    except (OSError, ValueError, SmokeFailure) as error:
        messages.put(error)
    finally:
        messages.put(None)


class CoreProcess:
    def __init__(self, process: subprocess.Popen[bytes]) -> None:
        self.process = process
        self.messages: Queue = Queue()
        self.sequence = 0
        if process.stdout is None or process.stdin is None:
            raise SmokeFailure("core process streams are unavailable")
        self.stdin = process.stdin
        self.reader = Thread(target=read_messages, args=(process.stdout, self.messages), daemon=True)
        self.reader.start()

    def receive(self, stage: str, match, seconds: float) -> dict:
        deadline = monotonic() + seconds
        while True:
            remaining = deadline - monotonic()
            if remaining <= 0:
                raise SmokeFailure(f"{stage}: timed out after {seconds:g} seconds")
            try:
                message = self.messages.get(timeout=remaining)
            except Empty:
                raise SmokeFailure(f"{stage}: timed out after {seconds:g} seconds") from None
            if message is None:
                raise SmokeFailure(f"{stage}: core closed stdout (exit {self.process.poll()})")
            if isinstance(message, Exception):
                raise SmokeFailure(f"{stage}: invalid NDJSON response: {type(message).__name__}") from message
            if match(message):
                return message

    def ready(self) -> None:
        ready = self.receive("app.ready", lambda msg: msg.get("method") == "app.ready", STARTUP_SECONDS)
        params = ready.get("params")
        require(isinstance(params, dict) and bool(params.get("version")), "app.ready: missing app version")

    def request(self, method: str, params: dict | None = None, seconds: float = REQUEST_SECONDS) -> dict:
        self.sequence += 1
        id_ = f"bundle-smoke-{self.sequence}"
        line = json.dumps({"jsonrpc": "2.0", "id": id_, "method": method, "params": params or {}})
        try:
            self.stdin.write(line.encode("utf-8") + b"\n")
            self.stdin.flush()
        except OSError as error:
            raise SmokeFailure(f"{method}: core closed stdin") from error
        response = self.receive(method, lambda msg: msg.get("id") == id_, seconds)
        if "error" in response:
            error = response["error"]
            code = error.get("code") if isinstance(error, dict) else "invalid envelope"
            raise SmokeFailure(f"{method}: JSON-RPC error {code}")
        result = response.get("result")
        require(isinstance(result, dict), f"{method}: missing result object")
        return result


def check_workflow(core: CoreProcess, expected_platform: str) -> dict:
    core.ready()
    before = core.request("app.bootstrap")
    require(before.get("platform") == expected_platform, "app.bootstrap: wrong platform")
    require(before.get("offline") is True, "app.bootstrap: core is not offline")
    require(before.get("demoDataLoaded") is False, "app.bootstrap: fresh data unexpectedly populated")
    require(before.get("configured") == {"jevKey": False, "secEmail": False},
            "app.bootstrap: expected unconfigured credentials")

    demo = core.request("demo.load")
    require(demo.get("loaded") is True and demo.get("counts") == EXPECTED_COUNTS,
            "demo.load: unexpected example-data counts")
    inbox = core.request("inbox.list")
    items = inbox["items"]
    require([item.get("relation") for item in items] == ["overturn", "weaken"]
            and inbox["summary"].get("pendingCount") == 3, "inbox.list: unexpected demo decisions")
    detail = core.request("decision.get", {"decisionId": items[0]["decisionId"]})
    require("4.5%" in detail["evidence"]["text"], "decision.get: expected original evidence missing")
    require(len(core.request("holdings.list")["items"]) == EXPECTED_COUNTS["holdings"],
            "holdings.list: unexpected holding count")
    history = core.request("scan.history", {"limit": 5})
    require(isinstance(history.get("items"), list) and history["budget"].get("limitTokens", 0) > 0,
            "scan.history: history or budget unavailable")
    accounts = core.request("paper.accounts")["items"]
    require(len(accounts) == 1 and accounts[0].get("initialCash") == "100000.0000",
            "paper.accounts: demo account unavailable")
    risk = core.request("risk.compute", {"scope": "holdings", "window": "6M", "currency": "USD"})
    observations = risk["window"]["observations"]
    matrix = risk["correlation"]["matrix"]
    require(observations >= 60 and matrix and all(len(row) == len(matrix) and row[i] == 1 for i, row in enumerate(matrix)),
            "risk.compute: invalid sample window or correlation matrix")
    require(core.request("settings.get").get("demoDataLoaded") is True,
            "settings.get: demo state was not persisted")
    require(core.request("app.shutdown", seconds=SHUTDOWN_SECONDS).get("ok") is True,
            "app.shutdown: expected success receipt")
    return {"platform": expected_platform, "offline": True, "demo_counts": demo["counts"],
            "pending_decisions": inbox["summary"]["pendingCount"], "risk_observations": observations,
            "checked": ["ready", "bootstrap", "demo", "inbox", "evidence", "holdings", "scan",
                        "paper", "risk", "settings", "shutdown"]}


def smoke(python: Path, resources: Path, expected_platform: str = "macos") -> dict:
    require(python.is_file(), f"embedded Python not found: {python}")
    require((resources / "demo" / "manifest.json").is_file(), "resources/demo/manifest.json is missing")
    require((resources / "calendars" / "us.json").is_file(), "resources/calendars/us.json is missing")
    with TemporaryDirectory(prefix="sentinel smoke ") as work:
        temporary = Path(work)
        home = temporary / "home"
        home.mkdir()
        # An allowlist removes user endpoint overrides, proxies, and credential variables.
        # The null keyring avoids accessing personal macOS Keychain entries.
        env = {
            "PATH": "/usr/bin:/bin",
            "HOME": str(home),
            "TMPDIR": str(temporary),
            "SENTINEL_OFFLINE": "1",
            "SENTINEL_CLOCK": "2026-11-02T08:35:00Z",
            "PYTHON_KEYRING_BACKEND": "keyring.backends.null.Keyring",
        }
        # Permit a protocol-only verification against the existing Windows core in development.
        if os.name == "nt":
            for name in ("SYSTEMROOT", "WINDIR"):
                if name in os.environ:
                    env[name] = os.environ[name]
        command = [str(python), "-I", "-B", "-m", "sentinel", "--data-dir", str(temporary / "data"),
                   "--resource-dir", str(resources), "--parent-pid", str(os.getpid())]
        stderr_path = temporary / "stderr.log"
        try:
            with stderr_path.open("wb") as stderr:
                with subprocess.Popen(command, cwd=resources, env=env, stdin=subprocess.PIPE,
                                      stdout=subprocess.PIPE, stderr=stderr) as process:
                    core = CoreProcess(process)
                    try:
                        result = check_workflow(core, expected_platform)
                        require(process.wait(timeout=SHUTDOWN_SECONDS) == 0, "core exited abnormally after shutdown")
                    except subprocess.TimeoutExpired:
                        raise SmokeFailure("core did not exit after shutdown") from None
                    finally:
                        if process.poll() is None:
                            process.kill()
                            process.wait(timeout=SHUTDOWN_SECONDS)
                        core.reader.join(timeout=1)
        except SmokeFailure as error:
            with stderr_path.open("rb") as stderr:
                stderr.seek(max(0, stderr_path.stat().st_size - 1200))
                tail = stderr.read().decode("utf-8", errors="replace").strip()
            if tail:
                raise SmokeFailure(f"{error}\nEmbedded core stderr (last 1200 bytes):\n{tail}") from error
            raise
    return result


def smoke_desktop(bundle: Path) -> dict:
    with (bundle / "Contents" / "Info.plist").open("rb") as stream:
        executable = plistlib.load(stream)["CFBundleExecutable"]
    binary = bundle / "Contents" / "MacOS" / executable
    with TemporaryDirectory(prefix="sentinel desktop ") as work:
        temporary = Path(work)
        data = temporary / "data"
        home = temporary / "home"
        home.mkdir()
        env = {"PATH": "/usr/bin:/bin", "HOME": str(home), "TMPDIR": str(temporary),
               "SENTINEL_OFFLINE": "1", "SENTINEL_DATA_DIR": str(data),
               "PYTHON_KEYRING_BACKEND": "keyring.backends.null.Keyring"}
        with (temporary / "desktop.log").open("w+b") as logfile:
            with subprocess.Popen([str(binary)], cwd=temporary, env=env, stdout=logfile,
                                  stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL) as process:
                try:
                    deadline = monotonic() + STARTUP_SECONDS
                    while monotonic() < deadline and process.poll() is None:
                        database = data / "sentinel.duckdb"
                        if database.is_file() and database.stat().st_size > 0:
                            sleep(3)
                            if process.poll() is None:
                                logfile.seek(0)
                                core_log = data / "logs" / "core.jsonl"
                                startup_error = core_log.is_file() and b"app.start_failed" in core_log.read_bytes()
                                rows = subprocess.check_output(["/bin/ps", "-axo", "pid=,ppid=,comm="], text=True)
                                children = (row.split(maxsplit=2) for row in rows.splitlines())
                                python_running = any(len(parts) == 3 and parts[1] == str(process.pid)
                                                     and parts[2].endswith("/python3.12") for parts in children)
                                if not startup_error and python_running and b"app.start_failed" not in logfile.read():
                                    return {"native_launcher": "opened", "embedded_database_created": True}
                            break
                        sleep(0.25)
                    logfile.seek(0)
                    tail = logfile.read()[-2000:].decode("utf-8", errors="replace").strip()
                    raise SmokeFailure(f"desktop launch did not establish its embedded core: {tail}")
                finally:
                    if process.poll() is None:
                        process.terminate()
                        try:
                            process.wait(timeout=SHUTDOWN_SECONDS)
                        except subprocess.TimeoutExpired:
                            process.kill()
                            process.wait(timeout=SHUTDOWN_SECONDS)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("bundle", type=Path, help="path to Sentinel.app")
    parser.add_argument("--desktop", action="store_true", help="launch the native executable instead")
    args = parser.parse_args()
    bundle = args.bundle.resolve()
    if sys.platform != "darwin":
        parser.error("native bundle verification must run on macOS")
    if bundle.suffix != ".app" or not (bundle / "Contents" / "Info.plist").is_file():
        parser.error(f"not a macOS .app bundle: {bundle}")
    resources = bundle / "Contents" / "Resources"
    try:
        result = smoke_desktop(bundle) if args.desktop else smoke(resources / "python" / "bin" / "python3.12", resources)
    except (SmokeFailure, OSError, KeyError, TypeError) as error:
        print(f"Offline bundled core check failed: {error}", file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

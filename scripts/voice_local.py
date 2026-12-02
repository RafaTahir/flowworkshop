"""Local Vosk speech service for Flow development. Run with python scripts/voice_local.py MODEL_DIRECTORY."""
import argparse
from collections import deque
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import struct
import threading
import time

from vosk import KaldiRecognizer, Model, SetLogLevel

MAX_BYTES = 44 + 30 * 16000 * 2
ORIGINS = {"http://localhost:5173", "http://127.0.0.1:5173", "https://flow-workshop.rafaeitahirmy.chatgpt.site"}


def audio_samples(data):
    if len(data) < 46 or len(data) > MAX_BYTES or (len(data) - 44) % 2:
        return None
    riff, length, wave, fmt, fmt_length, encoding, channels, rate, byte_rate, align, bits, label, size = struct.unpack("<4sI4s4sIHHIIHH4sI", data[:44])
    if (riff, length, wave, fmt, fmt_length, encoding, channels, rate, byte_rate, align, bits, label, size) != (
        b"RIFF", len(data)-8, b"WAVE", b"fmt ", 16, 1, 1, 16000, 32000, 2, 16, b"data", len(data)-44
    ):
        return None
    return data[44:]


class VoiceServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, address, model):
        super().__init__(address, Handler)
        self.model = model
        self.slots = threading.BoundedSemaphore(2)
        self.lock = threading.Lock()
        self.window = deque()
        self.day = None
        self.daily_count = 0

    def reserve(self):
        with self.lock:
            now = time.monotonic()
            while self.window and self.window[0] <= now - 600:
                self.window.popleft()
            day = datetime.now(timezone.utc).date()
            if day != self.day:
                self.daily_count = 0
                self.day = day
            if self.daily_count >= 300 or len(self.window) >= 8:
                return False
            self.window.append(now)
            self.daily_count += 1
            return True


class Handler(BaseHTTPRequestHandler):
    timeout = 10

    def log_message(self, fmt, *args):
        pass

    def answer(self, status, data=None):
        body = json.dumps(data).encode() if data is not None else b""
        self.send_response(status)
        origin = self.headers.get("Origin")
        if origin in ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Flow-Consent")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Vary", "Origin")
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if body:
            self.wfile.write(body)

    def do_OPTIONS(self):
        self.answer(204 if self.path == "/answer" and self.headers.get("Origin") in ORIGINS else 403)

    def do_POST(self):
        if self.path != "/answer" or self.headers.get("Origin") not in ORIGINS:
            return self.answer(403)
        if self.headers.get("X-Flow-Consent") != "voice-v1":
            return self.answer(400)
        if self.headers.get("Content-Type") != "audio/wav":
            return self.answer(415)
        length = self.headers.get("Content-Length", "")
        if not length.isascii() or not length.isdigit() or len(length) > 7 or not 44 < int(length) <= MAX_BYTES:
            return self.answer(413)
        if not self.server.slots.acquire(blocking=False):
            return self.answer(429)
        try:
            samples = audio_samples(self.rfile.read(int(length)))
            if samples is None:
                return self.answer(400)
            if not self.server.reserve():
                return self.answer(429)
            recognizer = KaldiRecognizer(self.server.model, 16000)
            phrases = []
            for offset in range(0, len(samples), 8000):
                if recognizer.AcceptWaveform(samples[offset:offset+8000]):
                    phrases.append(json.loads(recognizer.Result()).get("text", ""))
            phrases.append(json.loads(recognizer.FinalResult()).get("text", ""))
            self.answer(200, {"transcript": " ".join(filter(None, phrases))})
        finally:
            self.server.slots.release()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("model")
    parser.add_argument("--port", type=int, default=5174)
    args = parser.parse_args()
    SetLogLevel(-1)
    with VoiceServer(("127.0.0.1", args.port), Model(args.model)) as server:
        server.serve_forever()


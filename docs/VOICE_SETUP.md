# Voice answers

The public app can transcribe a short English answer without accounts or API keys. The browser uses a confirmed local speech engine where available. Otherwise a user may download the English Vosk model and run recognition in a WebAssembly worker, use device dictation, or return to the tiles. Every transcript requires confirmation. The microphone closes after 30 seconds, on cancellation, or when the page is hidden. Free-text answers may contain personal information; the private workspace can request `localOnly` to disable the Flow-hosted option.

The English model is Alpha Cephei's Apache-2.0 `vosk-model-small-en-us-0.15`. With consent the browser downloads the 41,184,862-byte archive from the Vosk-browser project pinned at commit `a4b0d0fe60359e5ea9800f810f6b6f6c1d2b03c6` (SHA-256 `f0b24bb92a48ca575b6a96500d6b543f0f079c573dfe85bbe16001fc0404e1d8`). The remote host receives an ordinary model download request. Audio is processed in the browser worker and the model may be cached in browser storage. Device keyboard dictation uses the OS vendor's own settings. [Model card and license](https://alphacephei.com/vosk/models) · [Browser runtime](https://github.com/ccoreilly/vosk-browser)

## Optional loopback service

The development service uses Python 3.12, `vosk==0.3.45` and the same unpacked model. Install the dependency in a virtual environment. Download the upstream English model, unpack it, and run `python scripts/voice_local.py /path/to/vosk-model-small-en-us-0.15`. Set `VITE_FLOW_VOICE_URL=http://127.0.0.1:5174/answer` in `.env.development.local`. Start Vite on port 5173. The service accepts the local development origin on port 5173, binds only to loopback, and never writes recordings or transcripts. Its in-process quota resets on service restart; it is intended for a single local developer.

## Optional hosted transcription

The site works independently of a hosted provider. The optional Supabase function requires explicit recording consent, an allowlist of exact origins, a dedicated project with the voice usage migration, and a server-side Deepgram account. Deploy the `flow-voice` function with gateway JWT verification disabled for this guest endpoint only. Define `FLOW_VOICE_ORIGINS` as comma-separated origins, `FLOW_VOICE_RATE_SECRET` as a strong secret, and `DEEPGRAM_API_KEY` on the function. The function uses the project's runtime URL and service-role secret to reserve quota. Configure only the public function URL in `VITE_FLOW_VOICE_URL`.

The function streams at most 30 seconds of mono 16 kHz PCM and caps request size at 960,044 bytes. The origin and consent header govern browser access. Database counters atomically enforce eight valid requests per ten-minute client bucket and 300 per UTC day across all instances. Without a trusted Cloudflare client IP, all such clients share a bucket. The function requests Deepgram model-improvement opt-out for every request. Neither audio nor transcript is written to application storage during transcription. When a customer confirms an answer, the destination screen applies its usual save behavior. [Provider retention](https://developers.deepgram.com/trust-security/your-data)


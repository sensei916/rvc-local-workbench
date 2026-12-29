> 这是原工作台的历史资料。2.0 请先阅读 [使用说明](../README.md)、[授权状态](model-registry.md) 和 [本次验收](acceptance-v2.md)。

# Model download optimization

The user still approves missing model assets before the first binary request. The downloader keeps the configured direct publisher first, the existing mirror policy, and all chunk, model-assembly and signature checks. It does not proxy traffic, change weights, adjust quality or override server limits.

- The former pool was three requests per asset. The new ceiling is six on capable desktop connections, four on portable or low-memory devices, and two with data-saver/2G indicators. Legacy two-origin verification remains bounded and unchanged. Each complete model is still assembled and verified separately.
- Digest-verified chunks can be resumed after a failed or interrupted download. They go into a separate, optional 256 MiB staging cache, with 24-hour eligibility and revalidation on reuse. Successfully saved models remove their staged chunks. The cache-clearing control clears staged parts too. Private browsing or quota can disable staging; any parts that were not fully verified and saved are fetched again.
- A model GET receiving HTTP 429 pauses that origin before the next request, honors exposed Retry-After (seconds or HTTP date), and stops rather than hopping to another mirror to evade a limit. If the server does not expose the header through CORS, the client waits at least 30 seconds before trying that origin again. The app does not upload audio or models.

## Reproducible Chromium check

Run `CHROME_PATH=/path/to/chromium node tests/download-bench.mjs /path/to/baseline` from this checkout with the project's normal dependencies. It downloads the same 24 synthetic 2 MiB chunks from localhost using the real downloader and verifies the assembled digest in both versions. The fixture delays each request by 100 ms and sends one 128 KiB frame per 12 ms per connection. It rejects duplicate requests and binary requests during preflight.

| Profile | Old median | New median | Time change |
|---|---:|---:|---:|
| Desktop, requests 3 → 6 | 4.43 s | 3.05 s | 31% shorter |
| Mobile emulation, requests 3 → 4 | 4.97 s | 4.05 s | 19% shorter |

Each median is three cold runs with alternating baseline/new order. With a single shared bandwidth cap (`BENCH_THROUGHPUT=shared`), one check per profile produced 6.20→6.39 s desktop and 6.28→6.67 s mobile; a saturated shared link gains no throughput from more requests. These are controlled synthetic transfers, not live CDN or physical phone speed claims.

In a reload-after-cancel run at 25% progress, the old build re-requested 24 chunks, and the new build re-requested 18 (12 MiB avoided). In a separate test immediately terminating the real worker at 35%, the new build re-requested 20 instead of 24 (8 MiB avoided); chunks whose disk writes were not committed were fetched again. Both restarted jobs verified the whole expected digest. Unit tests cover corrupt staged bytes, corrupt network parts, no preapproval binary transfer, and 429 without mirror hopping.

"""Independent duration, container and decode check on local generated files only."""
import hashlib
import json
import os
import pathlib
import subprocess
import sys

report = json.loads(pathlib.Path(sys.argv[1]).read_text())
folder = pathlib.Path(os.environ.get("EVIDENCE", "test-results"))
expected = float(sys.argv[2]) if len(sys.argv) > 2 else 1.6
types = {"mp4": "mp4", "webm": "webm", "opus": "ogg", "mp3": "mp3", "flac": "flac", "wav16": "wav", "wav24": "wav", "wav": "wav"}
details = {}
for fmt, info in report["formats"].items():
    if not info["supported"]:
        details[fmt] = {"supported": False}
        continue
    path = folder / ("codec-" + fmt + "." + info["extension"])
    assert hashlib.sha256(path.read_bytes()).hexdigest() == info["sha256"]
    data = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_format", "-show_streams",
        "-show_entries", "format=duration,format_name:stream=index,codec_name,codec_type,sample_rate,channels,duration,start_time",
        "-of", "json", str(path)]))
    data["packets"] = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_packets", "-show_entries", "packet=stream_index,pts_time,duration_time",
        "-of", "json", str(path)]))["packets"]
    assert types[fmt] in data["format"]["format_name"].split(","), fmt
    streams = {}
    for stream in data["streams"]:
        stream.pop("disposition", None)
        stream.pop("tags", None)
        idx = stream["index"]
        sequential = [p for p in data["packets"] if p["stream_index"] == idx]
        assert sequential
        last = sequential[-1]
        end = (round(float(last["pts_time"]) + float(last["duration_time"]), 6)
               if "pts_time" in last and "duration_time" in last else None)
        duration = float(stream.get("duration", end))
        kind = stream["codec_type"]
        if kind == "audio":
            assert int(stream["sample_rate"]) == 48000 and stream["channels"] == 2
        # MP3/Opus encoder priming can add a final packet.
        assert abs(duration - expected) <= (0.0001 if fmt in ("wav", "wav16", "wav24", "flac") else 0.05), (fmt, stream, last)
        streams[kind] = dict(stream, packets=len(sequential), endSeconds=end)
    assert set(streams) == ({"audio", "video"} if fmt in ("mp4", "webm") else {"audio"})
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-threads", "1", "-i", str(path), "-f", "null", "-"], check=True)
    pcm = subprocess.check_output(["ffmpeg", "-v", "error", "-xerror", "-i", str(path), "-map", "0:a:0", "-f", "f32le", "-"])
    frames = len(pcm) // 8
    assert abs(frames - 48000 * expected) <= (0.1 if fmt in ("wav", "wav16", "wav24", "flac") else 2400)
    details[fmt] = {"decodedFrames":frames, "sha256": info["sha256"], "container": data["format"]["format_name"],
                    "streams": streams, "decode": "ok"}
print(json.dumps({"seconds": expected, "formats": details}, indent=2))

import assert from "node:assert/strict";
import test from "node:test";
import facts from "../src/facts.json";
import { publisherVoiceModels } from "../src/engine/assets/publisher-voice-models";
import {
  contextModel,
  relativeAttentionProfile,
} from "../src/engine/assets/relative-attention";

test("relative-attention graph writes require the exact publisher key, size and hash", async () => {
  const short = new Uint8Array([0x3a, 0]).buffer;
  assert.equal((await contextModel("local-hoshino.onnx", short)).buffer, short);
  assert.equal((await contextModel("constructor", short)).buffer, short);
  assert.equal((await contextModel("hoshino.onnx", short)).buffer, short);
  assert.equal(await relativeAttentionProfile(short), null);
  const wrongRevision = new ArrayBuffer(
    publisherVoiceModels["hoshino.onnx"][0],
  );
  assert.equal(
    (await contextModel("hoshino.onnx", wrongRevision)).buffer,
    wrongRevision,
  );
});

test("exact publisher graph gates stay in sync with the existing voice catalog", () => {
  assert.equal(Object.keys(publisherVoiceModels).length, facts.length);
  for (const [id, , , , , , , , , hash] of facts) {
    const [bytes, expected] = publisherVoiceModels[`${id}.onnx`];
    assert.equal(hash, expected);
    assert.match(expected, /^[0-9a-f]{64}$/);
    assert(Number.isSafeInteger(bytes) && bytes > 0);
  }
});

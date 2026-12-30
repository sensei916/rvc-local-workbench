// Generate our exact 4× Lanczos peak meter. Float64 in each lane, tap order
// preserved. Only the final maximum is rounded, exactly as in dsp.ts.
// Inputs are two adjacent frames per vector, plus 15 left / 16 right samples.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import wabt from 'wabt'
const phases = ['a', 'b', 'c']
const wave = (ref, offset = 0) =>
  '(f64x2.promote_low_f32x4 (v128.load64_zero offset=' + offset + ' (local.get $' + ref + ')))'
const maximum = [
  '(f64x2.abs ' + wave('x', 60) + ')',
  ...phases.map((p) => '(f64x2.abs (local.get $' + p + '))'),
].reduce((a, b) => '(f64x2.pmax ' + a + ' ' + b + ')', wave('out'))
const source = [
  '(module',
  ' (memory (export "memory") 9 9)',
  ' (func (export "accumulate") (param $n i32)',
  '  (local $x i32) (local $out i32) (local $v v128)',
  '  (local $a v128) (local $b v128) (local $c v128)',
  '  (local.set $x (i32.const 1024))',
  '  (local.set $out (i32.const 264192))',
  '  (loop $next',
  ...phases.map((p) => ' (local.set $' + p + ' (v128.const i32x4 0 0 0 0))'),
  ...Array.from({ length: 32 }, (_, k) => [
    ' (local.set $v ' + wave('x', 4 * k) + ')',
    ...phases.map(
      (p, i) =>
        ' (local.set $' +
        p +
        ' (f64x2.add (local.get $' +
        p +
        ') (f64x2.mul (local.get $v) (v128.load64_splat offset=' +
        8 * (3 * k + i) +
        ' (i32.const 0)))))',
    ),
  ]).flat(),
  '   (v128.store64_lane 0 (local.get $out) (f32x4.demote_f64x2_zero ' + maximum + '))',
  '   (local.set $x (i32.add (local.get $x) (i32.const 8)))',
  '   (local.set $out (i32.add (local.get $out) (i32.const 8)))',
  '   (local.set $n (i32.sub (local.get $n) (i32.const 2)))',
  '   (br_if $next (i32.gt_s (local.get $n) (i32.const 0)))',
  '  )))',
].join('\n')
const box = (await wabt()).parseWat('peak-kernel.wat', source, { simd: true })
box.validate()
const { buffer } = box.toBinary({ write_debug_names: false })
box.destroy()
const file = 'src/engine/runtime/peak-kernel.json'
const text =
  JSON.stringify({
    sha256: createHash('sha256').update(buffer).digest('hex'),
    bytes: Buffer.from(buffer).toString('base64'),
  }) + '\n'
if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== text) throw Error('Rebuild with node scripts/compile-peak.mjs')
} else writeFileSync(file, text)
console.log('Verified peak FIR · ' + buffer.length + ' bytes · ' + JSON.parse(text).sha256)

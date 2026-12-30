// Generate an ephemeral, in-memory fixture certificate, limited to 127.0.0.1.
import { X509Certificate, createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
export function loopbackTls() {
  const pair = spawnSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-days',
      '1',
      '-subj',
      '/CN=127.0.0.1',
      '-addext',
      'subjectAltName=IP:127.0.0.1',
      '-keyout',
      '-',
      '-out',
      '-',
    ],
    { stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf8' },
  )
  assert.equal(pair.status, 0, 'Create in-memory loopback certificate')
  const cert = pair.stdout.slice(pair.stdout.indexOf('-----BEGIN CERTIFICATE'))
  const publicBytes = new X509Certificate(cert).publicKey.export({ format: 'der', type: 'spki' })
  return {
    key: pair.stdout,
    cert,
    trust: createHash('sha256').update(publicBytes).digest('base64'),
  }
}

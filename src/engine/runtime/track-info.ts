import {
  Input,
  BlobSource,
  WEBM,
  MP3,
  WAVE,
  MP4,
  FLAC,
  ADTS,
  QTFF,
  MATROSKA,
  OGG,
} from 'mediabunny'
// Explicit local binary demuxers. Playlist and network-backed sources are excluded.
export async function sourceClock(file: Blob, signal?: AbortSignal) {
  signal?.throwIfAborted()
  const media = new Input({
    source: new BlobSource(file),
    formats: [WAVE, FLAC, MP3, MP4, ADTS, OGG, WEBM, MATROSKA, QTFF],
  })
  const cancel = () => media.dispose()
  signal?.addEventListener('abort', cancel, { once: true })
  try {
    const audio = await media.getPrimaryAudioTrack()
    if (!audio) throw Error('AUDIO CLOCK')
    const [rate, channels, seconds] = await Promise.all([
      audio.getSampleRate(),
      audio.getNumberOfChannels(),
      audio.getDurationFromMetadata().catch(() => null),
    ])
    if (channels !== 1 && channels !== 2) throw Error('CHANNELS')
    if (seconds != null && (seconds > 14400 || seconds * rate * channels > 192000000))
      throw Error('AUDIO LIMIT')
    return rate
  } catch (error) {
    signal?.throwIfAborted()
    if (error instanceof Error && /^(CHANNELS|AUDIO LIMIT)$/.test(error.message)) throw error
    throw Error('AUDIO CLOCK')
  } finally {
    signal?.removeEventListener('abort', cancel)
    media.dispose()
  }
}

import { persistTrack, verifiedBlob, loadTrack } from '../projects/store'
import { renderTimeline, monitorArrangement } from '../engine/mix/render'
import { analyze, envelope } from '../engine/analysis/contour'
import { exportProject, importProject, stemPack, pack } from '../projects/archive'
import { lufs, amp, peak, type Track } from '../engine/dsp'
import type { Progress } from '../engine/store'
import type { NativeResult } from '../timeline/model'
export async function execute(j: any, progress: Progress) {
  switch (j.action) {
    case 'store':
      return persistTrack(j.input, j.name, j.category)
    case 'read':
      return loadTrack(j.source)
    case 'analysis':
      return analyze(j.source)
    case 'peaks':
      return envelope(await loadTrack(j.source), j.span, j.from, j.until)
    case 'monitor':
      return monitorArrangement(j.project, progress)
    case 'mix':
      return renderTimeline(j.project, j.results, progress)
    case 'open':
      return importProject(j.file)
    case 'save':
      return exportProject(j.session)
    case 'batch': {
      const parts = [],
        manifest = []
      for (const i of j.items) {
        parts.push({ name: i.name, blob: await verifiedBlob(i.id) })
        manifest.push({
          file: i.name,
          title: i.title,
          sha256: i.id,
          sampleRate: i.rate,
          frames: i.frames,
        })
        progress('export', parts.length / j.items.length, i.name)
      }
      parts.push({ name: 'masters.json', blob: new Blob([JSON.stringify(manifest, null, 2)]) })
      return pack(parts)
    }
    case 'stems': {
      const b = j.session.bounce
      if (!b) throw Error('NO MIX')
      return stemPack(
        b.stems,
        b.master,
        b.raw.flatMap((v: NativeResult) => (v.backing ? [v.vocal, v.backing] : [v.vocal])),
      )
    }
    case 'native': {
      const vocal = await persistTrack(
        { rate: j.rate, channels: [j.vocal] },
        j.name + ' · Vocal',
        'vocal',
      )
      const backing = j.back.length
        ? await persistTrack({ rate: j.rate, channels: j.back }, j.name + ' · Backing', 'backing')
        : undefined
      return { vocal, backing }
    }
    case 'match': {
      const inputs: Track[] = j.inputs
      const values = inputs.map((t) => lufs(t.channels, t.rate))
      const common = Math.min(
        -16,
        ...inputs.map((t, i) =>
          values[i] > -70
            ? values[i] - 1.01 - 20 * Math.log10(Math.max(peak(t.channels), 1e-8))
            : -16,
        ),
      )
      return inputs.map((t, i) => ({
        rate: t.rate,
        channels: t.channels.map((c) =>
          c.map((v) => v * (values[i] <= -70 ? 1 : amp(common - values[i]))),
        ),
      }))
    }
    default:
      throw Error('UNKNOWN JOB')
  }
}

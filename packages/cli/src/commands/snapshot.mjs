export function snapshotDiffCommand({ client, snapshotId, json = false }) {
  return client.get(`/api/v1/ai/snapshots/${encodeURIComponent(snapshotId)}/diff`).then((diff) =>
    json ? JSON.stringify(diff, null, 2) : summarizeSnapshotDiff(diff))
}

function summarizeSnapshotDiff(diff = {}) {
  const report = diff.diff ?? diff
  const summary = report.summary ?? diff.summary ?? report
  const counts = ['create', 'update', 'delete', 'unchanged']
    .filter((key) => Number.isFinite(summary[key]))
    .map((key) => `${key}: ${summary[key]}`)
  return [`Snapshot diff${diff.snapshotId ? ` ${diff.snapshotId}` : ''}`, ...counts].join('\n')
}

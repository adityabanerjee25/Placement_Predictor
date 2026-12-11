export function readinessChart(points) {
  const valid = points.filter(point => Number.isFinite(new Date(point.date).getTime()) && Number.isFinite(point.score) && point.score >= 0 && point.score <= 100)
  const series = []
  let previousVersion
  const grouped = valid.map((point, index) => {
    if (index === 0 || !point.modelVersion || point.modelVersion !== previousVersion) series.push(`readiness${series.length}`)
    previousVersion = point.modelVersion
    return { ...point, series: series.at(-1) }
  })
  return {
    series,
    data: grouped.map(point => ({ date: new Date(point.date), score: point.score, modelVersion: point.modelVersion,
      ...Object.fromEntries(series.map(key => [key, key === point.series ? point.score : null])) })),
  }
}

async function request(path, options = {}) {
  const res = await fetch(path, options)
  if (!res.ok) {
    let detail = res.statusText
    try {
      const body = await res.json()
      detail = body.detail || JSON.stringify(body)
    } catch {}
    throw new Error(`API ${res.status}: ${detail}`)
  }
  if (res.status === 204) return null
  return res.json()
}

function json(method, body) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
}

// ---- Sessions ----

export function getSessions() {
  return request('/api/sessions/')
}

export function createSession(session) {
  return request('/api/sessions/', json('POST', session))
}

export function getSession(id) {
  return request(`/api/sessions/${id}`)
}

export function deleteSession(id) {
  return request(`/api/sessions/${id}`, { method: 'DELETE' })
}

export function getSessionStats(id) {
  return request(`/api/sessions/${id}/stats`)
}

// ---- Clips ----

export function uploadClip(sessionId, file) {
  const form = new FormData()
  form.append('file', file)
  return request(`/api/clips/upload/${sessionId}`, { method: 'POST', body: form })
}

export function getClip(clipId) {
  return request(`/api/clips/${clipId}`)
}

export function getClipStatus(clipId) {
  return request(`/api/clips/${clipId}/status`)
}

export function reanalyzeClip(clipId) {
  return request(`/api/clips/${clipId}/reanalyze`, { method: 'POST' })
}

// ---- Events ----

export function getEvents(clipId) {
  return request(`/api/events/clip/${clipId}`)
}

export function createEvent(event) {
  return request('/api/events/', json('POST', event))
}

export function deleteEvent(eventId) {
  return request(`/api/events/${eventId}`, { method: 'DELETE' })
}

// ---- Coaching ----

export function generateCoaching(sessionId) {
  return request(`/api/coaching/generate/${sessionId}`, { method: 'POST' })
}

export function getCoaching(sessionId) {
  return request(`/api/coaching/${sessionId}`)
}

// ---- Benchmarks ----

export function getBenchmarks() {
  return request('/api/benchmarks')
}

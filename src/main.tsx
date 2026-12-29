// The pre-2.0 workflow stays available, including its explicit demo and adapter tests.
const query = new URLSearchParams(location.search)
if (query.has('classic') || query.has('demo')) void import('./classic')
else void import('./studio/App')

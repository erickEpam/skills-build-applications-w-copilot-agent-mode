import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Suggestion = {
  title: string;
  reason: string;
};

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Suggestion[]>();
  const [error, setError] = useState('');

  useEffect(() => {
    const userEmail = encodeURIComponent('mona@example.com');
    getJson<{ suggestions: Suggestion[] }>(`/api/workouts/suggestions/${userEmail}`)
      .then((data) => setSuggestions(data.suggestions))
      .catch(() => setError('Unable to load workout suggestions.'));
  }, []);

  return <section className="card h-100"><div className="card-body">
    <h2 className="h4">Workout suggestions</h2>
    <p>Recommend workouts from activity patterns.</p>
    {error && <p role="alert">{error}</p>}
    {!error && suggestions === undefined && <p role="status">Loading workout suggestions...</p>}
    {!error && suggestions?.length === 0 && <p>No workout suggestions found.</p>}
    {!error && suggestions && suggestions.length > 0 && <ul>
      {suggestions.map((suggestion, index) => <li key={`${suggestion.title}-${index}`}>
        <strong>{suggestion.title}</strong>: {suggestion.reason}
      </li>)}
    </ul>}
  </div></section>;
}

import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Standing = {
  teamName: string;
  totalPoints: number;
  rank: number;
};

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<Standing[]>();
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ leaderboard: Standing[] }>('/api/leaderboard')
      .then((data) => setLeaderboard(data.leaderboard))
      .catch(() => setError('Unable to load leaderboard.'));
  }, []);

  return <section className="card h-100"><div className="card-body">
    <h2 className="h4">Leaderboard</h2>
    <p>Compare team point totals.</p>
    {error && <p role="alert">{error}</p>}
    {!error && leaderboard === undefined && <p role="status">Loading leaderboard...</p>}
    {!error && leaderboard?.length === 0 && <p>No leaderboard scores found.</p>}
    {!error && leaderboard && leaderboard.length > 0 && <ol>
      {leaderboard.map((standing) => <li key={standing.rank}>
        {standing.teamName}: {standing.totalPoints} points (rank {standing.rank})
      </li>)}
    </ol>}
  </div></section>;
}

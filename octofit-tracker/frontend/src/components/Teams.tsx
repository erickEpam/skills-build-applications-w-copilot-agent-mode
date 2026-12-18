import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = {
  name: string;
  members: string[];
};

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>();
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch(() => setError('Unable to load teams.'));
  }, []);

  return <section className="card h-100"><div className="card-body">
    <h2 className="h4">Teams</h2>
    <p>Manage teams and members.</p>
    {error && <p role="alert">{error}</p>}
    {!error && teams === undefined && <p role="status">Loading teams...</p>}
    {!error && teams?.length === 0 && <p>No teams found.</p>}
    {!error && teams && teams.length > 0 && <ul>
      {teams.map((team, index) => <li key={`${team.name}-${index}`}>
        {team.name}: {team.members.join(', ')}
      </li>)}
    </ul>}
  </div></section>;
}

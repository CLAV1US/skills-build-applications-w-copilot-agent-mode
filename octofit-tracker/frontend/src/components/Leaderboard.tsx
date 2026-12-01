import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Entry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [entries, setEntries] = useState<Entry[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ leaderboard: Entry[] }>('/api/leaderboard')
      .then((data) => setEntries(data.leaderboard))
      .catch(() => setError('Unable to load leaderboard'));
  }, []);
  return <section><h2>Leaderboard</h2>
    {error ? <p role="alert">{error}</p> : entries === undefined ? <p role="status">Loading leaderboard...</p> :
      entries.length === 0 ? <p>No leaderboard rankings available.</p> :
        <ol className="list-group list-group-numbered">{entries.map((entry, index) =>
          <li className="list-group-item" key={index}><strong>{entry.teamName}</strong>: {entry.totalPoints} points</li>)}</ol>}
  </section>;
}

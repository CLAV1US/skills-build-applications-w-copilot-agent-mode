import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Workout = { title: string; reason?: string };

export default function Workouts() {
  const [workouts, setWorkouts] = useState<Workout[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ suggestions: Workout[] }>('/api/workouts/suggestions/mona%40example.com')
      .then((data) => setWorkouts(data.suggestions))
      .catch(() => setError('Unable to load workout suggestions'));
  }, []);
  return <section><h2>Workout suggestions</h2>
    {error ? <p role="alert">{error}</p> : workouts === undefined ? <p role="status">Loading workout suggestions...</p> :
      workouts.length === 0 ? <p>No workout suggestions available.</p> :
        <div className="list-group">{workouts.map((workout, index) =>
          <div className="list-group-item" key={index}><strong>{workout.title}</strong>{workout.reason ? ` - ${workout.reason}` : ''}</div>)}</div>}
  </section>;
}

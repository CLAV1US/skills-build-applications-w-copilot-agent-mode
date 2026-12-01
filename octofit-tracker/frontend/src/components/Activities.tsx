import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Activity = { type: string; minutes: number; points: number };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((data) => setActivities(data.activities))
      .catch(() => setError('Unable to load activities'));
  }, []);
  return <section><h2>Activities</h2>
    {error ? <p role="alert">{error}</p> : activities === undefined ? <p role="status">Loading activities...</p> :
      activities.length === 0 ? <p>No activities found.</p> :
        <div className="list-group">{activities.map((activity, index) =>
          <div className="list-group-item" key={index}>{activity.type} - {activity.minutes} minutes ({activity.points} points)</div>)}</div>}
  </section>;
}

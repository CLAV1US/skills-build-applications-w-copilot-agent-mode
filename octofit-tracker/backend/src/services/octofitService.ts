import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function notFound(message: string) {
  return Object.assign(new Error(message), { status: 404 });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function objectId(value: unknown) {
  if (typeof value !== 'string' || !mongoose.Types.ObjectId.isValid(value)) return null;
  return new mongoose.Types.ObjectId(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw badRequest('Activity data is required');
  const userId = objectId(input.userId);
  const teamId = objectId(input.teamId);
  if (!userId || !teamId) throw badRequest('A valid userId and teamId are required');
  if (typeof input.type !== 'string' || !input.type.trim()) throw badRequest('Activity type is required');
  if (typeof input.minutes !== 'number' || !Number.isInteger(input.minutes) || input.minutes < 1) {
    throw badRequest('Minutes must be a positive integer');
  }
  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) throw notFound('User or team does not exist');
  const activity = await Activity.create({
    user: userId,
    team: teamId,
    type: input.type.trim(),
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw badRequest('Team data is required');
  if (typeof input.name !== 'string' || !input.name.trim()) throw badRequest('Team name is required');
  if (typeof input.mascot !== 'string' || !input.mascot.trim()) throw badRequest('Team mascot is required');
  const memberValues = Array.isArray(input.members) ? input.members : [];
  const memberIds = memberValues.map(objectId);
  if (memberIds.some((id) => id === null)) throw badRequest('Members must contain valid user IDs');
  const ids = memberIds as mongoose.Types.ObjectId[];
  if (ids.length !== await User.countDocuments({ _id: { $in: ids } })) throw notFound('One or more team members do not exist');
  const team = await Team.create({ name: input.name.trim(), mascot: input.mascot.trim(), members: ids });
  await User.updateMany({ _id: { $in: ids } }, { $set: { team: team._id } });
  return team.toObject();
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    { $lookup: { from: 'teams', localField: '_id', foreignField: '_id', as: 'team' } },
    { $unwind: '$team' },
    { $sort: { totalPoints: -1, 'team.name': 1 } },
  ]);
  return totals.map((entry, index) => ({
    teamName: entry.team.name,
    totalPoints: entry.totalPoints,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  const email = decodeURIComponent(userEmail).trim().toLowerCase();
  const user = await User.findOne({ email });
  if (!user) throw notFound('User not found');
  const activities = await Activity.find({ user: user._id }).lean();
  const enduranceActivities = activities.filter((activity) =>
    ['run', 'cycle', 'walk', 'swim', 'cardio'].includes(activity.type.toLowerCase()),
  );
  const strengthActivities = activities.filter((activity) =>
    ['strength', 'weights', 'lifting'].includes(activity.type.toLowerCase()),
  );
  const focus = strengthActivities.length > enduranceActivities.length
    ? 'strength'
    : enduranceActivities.length > 0
      ? 'endurance'
      : user.fitnessGoal.toLowerCase();
  const workouts = await Workout.find({}).lean();
  const matching = workouts.filter((workout) => workout.focus.toLowerCase() === focus);
  const suggestions = (matching.length > 0 ? matching : workouts).map((workout) => ({
    ...workout,
    reason: strengthActivities.length > 0
      ? `Matches your strength activity pattern`
      : enduranceActivities.length > 0
        ? `Matches your ${enduranceActivities[0].type} endurance activity`
        : `Matches your ${user.fitnessGoal} fitness goal`,
  }));
  return suggestions;
}

export { User };

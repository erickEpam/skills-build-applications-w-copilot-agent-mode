import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function invalidActivity(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function invalidTeam(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') throw invalidActivity('Invalid activity');
  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || !mongoose.Types.ObjectId.isValid(userId)
    || !mongoose.Types.ObjectId.isValid(teamId)
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
  ) {
    throw invalidActivity('Invalid activity');
  }

  const [user, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!user || !team) throw invalidActivity('Activity references an unknown user or team');

  return Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') throw invalidTeam('Invalid team');
  const { name, mascot, members = [] } = input as Record<string, unknown>;
  if (
    typeof name !== 'string'
    || name.trim().length === 0
    || typeof mascot !== 'string'
    || mascot.trim().length === 0
    || !Array.isArray(members)
    || members.some((member) => typeof member !== 'string' || !mongoose.Types.ObjectId.isValid(member))
  ) {
    throw invalidTeam('Invalid team');
  }

  return Team.create({ name, mascot, members });
}

export async function getLeaderboard() {
  const standings = await Activity.aggregate<{ teamName: string; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    {
      $lookup: {
        from: Team.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    { $unwind: '$team' },
    {
      $project: {
        _id: 0,
        teamName: '$team.name',
        totalPoints: 1,
      },
    },
    { $sort: { totalPoints: -1 } },
  ]);

  return standings.map((standing, index) => ({ ...standing, rank: index + 1 }));
}

export async function suggestWorkouts(_userEmail: string) {
  const user = await User.findOne({ email: _userEmail }).lean();
  if (!user) throw Object.assign(new Error('Unknown user'), { status: 404 });

  const activities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(10)
    .lean();
  const workouts = await Workout.find().lean();
  const goal = user.fitnessGoal.toLowerCase();
  const activityTypes = activities.map((activity) => activity.type.toLowerCase());
  const focusForActivity = (activityType: string) => {
    if (activityType === 'run' || activityType === 'cycle' || activityType === 'walk') return 'endurance';
    return activityType;
  };

  const ranked = workouts.map((workout) => {
    const focus = workout.focus.toLowerCase();
    const goalMatch = focus === goal;
    const activityMatches = activityTypes.filter((activityType) => focusForActivity(activityType) === focus);
    const score = (goalMatch ? 3 : 0) + activityMatches.length;
    const reasons = [];
    if (goalMatch) reasons.push(`matches your ${user.fitnessGoal} fitness goal`);
    if (activityMatches.length > 0) reasons.push(`matches your recent ${activityMatches.join(', ')} activity`);
    return {
      ...workout,
      score,
      reason: reasons.length > 0 ? `This workout ${reasons.join(' and ')}.` : 'This workout is available for your fitness plan.',
    };
  });

  ranked.sort((left, right) => right.score - left.score);
  return ranked.map(({ score: _score, ...workout }) => workout);
}

export { User };

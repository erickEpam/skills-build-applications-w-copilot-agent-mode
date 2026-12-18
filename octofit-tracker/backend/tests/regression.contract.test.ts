import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Activity, Team, User, Workout } from '../src/models/index.js';

let mongo: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}, 60_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([Activity.deleteMany({}), Team.deleteMany({}), User.deleteMany({}), Workout.deleteMany({})]);
});

describe('OctoFit API regression contracts', () => {
  it('returns no workout suggestions when no workout matches the user', async () => {
    await User.create({
      name: 'Strength user',
      email: 'strength@example.com',
      fitnessGoal: 'strength',
    });
    await Workout.create({
      title: 'Endurance only',
      focus: 'endurance',
      minutes: 30,
      difficulty: 'moderate',
    });

    const response = await request(app).get('/api/workouts/suggestions/strength%40example.com');

    expect(response.status).toBe(200);
    expect(response.body.suggestions).toEqual([]);
  });

  it('includes teams with zero activity points in the leaderboard', async () => {
    const activeTeam = await Team.create({ name: 'Active team', mascot: 'Active', members: [] });
    const emptyTeam = await Team.create({ name: 'Empty team', mascot: 'Empty', members: [] });
    const user = await User.create({
      name: 'Active user',
      email: 'active@example.com',
      team: activeTeam._id,
      fitnessGoal: 'mobility',
    });
    await Activity.create({
      user: user._id,
      team: activeTeam._id,
      type: 'walk',
      minutes: 10,
      points: 10,
      occurredAt: new Date(),
    });

    const response = await request(app).get('/api/leaderboard');

    expect(response.status).toBe(200);
    expect(response.body.leaderboard).toEqual([
      { teamName: 'Active team', totalPoints: 10, rank: 1 },
      { teamName: 'Empty team', totalPoints: 0, rank: 2 },
    ]);
  });
});

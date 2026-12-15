import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import Application from '../models/Application.js';

let mongoServer;
let server;
let baseUrl;

const request = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json();
  return { status: response.status, data };
};

describe('TrackWise REST API Integration Tests', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);

    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  beforeEach(async () => {
    await Application.deleteMany({});
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.close();
    await mongoServer.stop();
  });

  it('GET /api/health returns 200 with ok status and timestamp', async () => {
    const { status, data } = await request('/api/health');

    assert.equal(status, 200);
    assert.equal(data.status, 'ok');
    assert.ok(typeof data.timestamp === 'string' && !Number.isNaN(Date.parse(data.timestamp)));
  });

  it('POST /api/applications returns 400 when company or role is missing', async () => {
    const missingCompany = await request('/api/applications', {
      method: 'POST',
      body: JSON.stringify({ role: 'Frontend Intern' }),
    });
    assert.equal(missingCompany.status, 400);
    assert.equal(missingCompany.data.success, false);

    const missingRole = await request('/api/applications', {
      method: 'POST',
      body: JSON.stringify({ company: 'Acme Corp' }),
    });
    assert.equal(missingRole.status, 400);
    assert.equal(missingRole.data.success, false);

    const invalidUrl = await request('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company: 'Acme Corp',
        role: 'Backend Intern',
        jobUrl: 'javascript:alert(1)',
      }),
    });
    assert.equal(invalidUrl.status, 400);
    assert.equal(invalidUrl.data.success, false);
  });

  it('POST /api/applications returns 400 for an invalid status', async () => {
    const { status, data } = await request('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company: 'Acme Corp',
        role: 'Backend Intern',
        status: 'Pending',
      }),
    });

    assert.equal(status, 400);
    assert.equal(data.success, false);
  });

  it('POST /api/applications creates a valid application and returns 201', async () => {
    const deadline = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const { status, data } = await request('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        company: 'Stripe',
        role: 'Software Engineering Intern',
        type: 'Internship',
        status: 'Assessment',
        jobUrl: 'https://stripe.com/jobs',
        nextDeadline: deadline,
        notes: 'Online assessment due tomorrow.',
      }),
    });

    assert.equal(status, 201);
    assert.equal(data.success, true);
    assert.equal(data.data.company, 'Stripe');
    assert.equal(data.data.role, 'Software Engineering Intern');
    assert.equal(data.data.status, 'Assessment');
    assert.ok(data.data._id);
  });

  it('PATCH /api/applications/:id updates status and notes and returns 200', async () => {
    const created = await Application.create({
      company: 'Datadog',
      role: 'Cloud Intern',
      type: 'Internship',
      status: 'Applied',
    });

    const { status, data } = await request(`/api/applications/${created._id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'Interview',
        notes: 'Technical screen scheduled for Friday.',
      }),
    });

    assert.equal(status, 200);
    assert.equal(data.success, true);
    assert.equal(data.data.status, 'Interview');
    assert.equal(data.data.notes, 'Technical screen scheduled for Friday.');
  });

  it('GET /api/applications/stats accurately computes responseRate and 48h urgent applications', async () => {
    const now = Date.now();

    await Application.insertMany([
      {
        company: 'Urgent Co',
        role: 'SWE Intern',
        status: 'Assessment',
        nextDeadline: new Date(now + 12 * 60 * 60 * 1000),
      },
      {
        company: 'Soon Co',
        role: 'Backend Intern',
        status: 'Interview',
        nextDeadline: new Date(now + 36 * 60 * 60 * 1000),
      },
      {
        company: 'Later Co',
        role: 'Full-Stack Engineer',
        type: 'Full-Time',
        status: 'Applied',
        nextDeadline: new Date(now + 96 * 60 * 60 * 1000),
      },
      {
        company: 'Offer Co',
        role: 'Platform Engineer',
        type: 'Full-Time',
        status: 'Offer',
        nextDeadline: new Date(now + 10 * 60 * 60 * 1000),
      },
      {
        company: 'Rejected Co',
        role: 'QA Intern',
        status: 'Rejected',
        nextDeadline: new Date(now + 8 * 60 * 60 * 1000),
      },
    ]);

    const { status, data } = await request('/api/applications/stats');

    assert.equal(status, 200);
    assert.equal(data.success, true);
    assert.equal(data.data.total, 5);
    assert.equal(data.data.byStatus.Assessment, 1);
    assert.equal(data.data.byStatus.Interview, 1);
    assert.equal(data.data.byStatus.Applied, 1);
    assert.equal(data.data.byStatus.Offer, 1);
    assert.equal(data.data.byStatus.Rejected, 1);
    // (1 Assessment + 1 Interview + 1 Offer) / 5 = 60%
    assert.equal(data.data.responseRate, 60);
    // Only active (non-Offer, non-Rejected) within 48h: Urgent Co (12h) and Soon Co (36h)
    assert.equal(data.data.urgentApplications.length, 2);
    assert.equal(data.data.urgentApplications[0].company, 'Urgent Co');
    assert.equal(data.data.urgentApplications[1].company, 'Soon Co');
  });

  it('GET /api/applications sorts dated deadlines ascending before null deadlines and filters cleanly', async () => {
    const now = Date.now();

    await Application.insertMany([
      {
        company: 'No Deadline Corp',
        role: 'Frontend Engineer',
        type: 'Full-Time',
        status: 'Applied',
        nextDeadline: null,
      },
      {
        company: 'Later Deadline Corp',
        role: 'Backend Intern',
        type: 'Internship',
        status: 'Interview',
        nextDeadline: new Date(now + 72 * 60 * 60 * 1000),
      },
      {
        company: 'Earliest Deadline Corp',
        role: 'Product Intern',
        type: 'Internship',
        status: 'Assessment',
        nextDeadline: new Date(now + 12 * 60 * 60 * 1000),
      },
    ]);

    const allRes = await request('/api/applications');
    assert.equal(allRes.status, 200);
    assert.deepEqual(
      allRes.data.data.map((a) => a.company),
      ['Earliest Deadline Corp', 'Later Deadline Corp', 'No Deadline Corp']
    );

    const searchRes = await request('/api/applications?type=Internship&search=backend');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.count, 1);
    assert.equal(searchRes.data.data[0].company, 'Later Deadline Corp');
  });

  it('Handles invalid ObjectIds with 400 and deletes an application with 200', async () => {
    const invalidPatch = await request('/api/applications/not-a-valid-id', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Offer' }),
    });
    assert.equal(invalidPatch.status, 400);

    const invalidDelete = await request('/api/applications/12345', {
      method: 'DELETE',
    });
    assert.equal(invalidDelete.status, 400);

    const created = await Application.create({
      company: 'Figma',
      role: 'Design Systems Intern',
    });

    const delRes = await request(`/api/applications/${created._id}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.data.success, true);

    const missingRes = await request(`/api/applications/${created._id}`, {
      method: 'DELETE',
    });
    assert.equal(missingRes.status, 404);
  });
});

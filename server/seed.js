import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import Application from './models/Application.js';

const hoursFromNow = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000);
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

export const buildSeedApplications = () => [
  {
    company: 'Stripe',
    role: 'Software Engineering Intern',
    type: 'Internship',
    status: 'Assessment',
    jobUrl: 'https://stripe.com/jobs/university',
    appliedDate: daysAgo(6),
    nextDeadline: hoursFromNow(26),
    notes: 'HackerRank backend coding challenge (90 mins). Focus on API rate limiting & idempotency.',
  },
  {
    company: 'Datadog',
    role: 'Backend Systems Intern',
    type: 'Internship',
    status: 'Interview',
    jobUrl: 'https://careers.datadoghq.com',
    appliedDate: daysAgo(11),
    nextDeadline: hoursFromNow(34),
    notes: 'Technical screen round 1 with Staff Engineer. Review time-series indexing and Go concurrency.',
  },
  {
    company: 'Linear',
    role: 'Full-Stack Product Engineer',
    type: 'Full-Time',
    status: 'Interview',
    jobUrl: 'https://linear.app/careers',
    appliedDate: daysAgo(14),
    nextDeadline: hoursFromNow(120),
    notes: 'Architecture deep-dive scheduled. Prepare local-first sync engine walkthrough.',
  },
  {
    company: 'Vercel',
    role: 'Developer Experience Engineer',
    type: 'Full-Time',
    status: 'Offer',
    jobUrl: 'https://vercel.com/careers',
    appliedDate: daysAgo(28),
    nextDeadline: null,
    notes: 'Verbal and written offer received! Reviewing equity package and start date.',
  },
  {
    company: 'Figma',
    role: 'Product Engineering Intern',
    type: 'Internship',
    status: 'Applied',
    jobUrl: 'https://www.figma.com/careers',
    appliedDate: daysAgo(3),
    nextDeadline: hoursFromNow(168),
    notes: 'Submitted portfolio and referral from university alumni.',
  },
  {
    company: 'Notion',
    role: 'Junior Platform Engineer',
    type: 'Full-Time',
    status: 'Rejected',
    jobUrl: 'https://www.notion.so/careers',
    appliedDate: daysAgo(21),
    nextDeadline: null,
    notes: 'Completed recruiter call; role filled internally before onsite loop.',
  },
];

const runSeed = async () => {
  await connectDB();
  await Application.deleteMany({});
  const inserted = await Application.insertMany(buildSeedApplications());
  console.log(`Seeded ${inserted.length} TrackWise sample applications.`);
  await mongoose.connection.close();
};

const isDirectRun =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));

if (isDirectRun) {
  runSeed().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

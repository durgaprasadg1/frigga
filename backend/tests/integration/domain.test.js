const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Loan = require('../../src/models/Loan');
const {
  connectTestDatabase,
  clearTestDatabase,
  closeTestDatabase,
} = require('../helpers/testDb');

beforeAll(async () => {
  await connectTestDatabase();
});

afterEach(async () => {
  if (User.db.readyState === 1) {
    await clearTestDatabase();
  }
});

afterAll(async () => {
  await closeTestDatabase();
});

async function createSession(email = 'domain@example.com') {
  await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Domain User',
      email,
      password: 'Securepass123',
    })
    .expect(201);
  const login = await request(app)
    .post('/api/v1/auth/login')
    .send({
      email,
      password: 'Securepass123',
    })
    .expect(200);
  return {
    userId: login.body.data.id,
    cookie: login.headers['set-cookie'][0].split(';', 1)[0],
  };
}

async function createBorrower(cookie, name = 'Alex Borrower') {
  const response = await request(app)
    .post('/api/v1/borrowers')
    .set('Cookie', cookie)
    .send({ name });
  expect(response.status).toBe(201);
  return response.body.data;
}

function createLoanPayload(borrowerId, index = 0) {
  const lentOn = new Date('2026-01-01T00:00:00.000Z');
  const dueOn = new Date(
    `2026-01-${String(index + 2).padStart(2, '0')}T00:00:00.000Z`,
  );
  return {
    borrowerId,
    itemName: `Book ${index}`,
    category: 'BOOK',
    lentOn: lentOn.toISOString(),
    dueOn: dueOn.toISOString(),
  };
}

describe('borrower, loan, and dashboard APIs', () => {
  test('supports borrower CRUD and prevents deleting a borrower with active loans', async () => {
    const { cookie } = await createSession();
    const borrower = await createBorrower(cookie);

    const listed = await request(app)
      .get('/api/v1/borrowers?page=1&limit=10')
      .set('Cookie', cookie)
      .expect(200);
    expect(listed.body.data).toHaveLength(1);
    expect(listed.body.meta).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });

    const fetched = await request(app)
      .get(`/api/v1/borrowers/${borrower._id}`)
      .set('Cookie', cookie)
      .expect(200);
    expect(fetched.body.data.name).toBe('Alex Borrower');

    const updated = await request(app)
      .patch(`/api/v1/borrowers/${borrower._id}`)
      .set('Cookie', cookie)
      .send({ name: 'Alex Updated' })
      .expect(200);
    expect(updated.body.data.name).toBe('Alex Updated');

    const loan = await request(app)
      .post('/api/v1/loans')
      .set('Cookie', cookie)
      .send(createLoanPayload(borrower._id))
      .expect(201);

    await request(app)
      .delete(`/api/v1/borrowers/${borrower._id}`)
      .set('Cookie', cookie)
      .expect(409);

    await request(app)
      .post(`/api/v1/loans/${loan.body.data._id}/return`)
      .set('Cookie', cookie)
      .expect(200);
    await request(app)
      .delete(`/api/v1/borrowers/${borrower._id}`)
      .set('Cookie', cookie)
      .expect(200);
  });

  test('accepts blank optional borrower fields and clears them on update', async () => {
    const { cookie } = await createSession();

    const created = await request(app)
      .post('/api/v1/borrowers')
      .set('Cookie', cookie)
      .send({ name: 'Blank Fields', phone: '123', email: '', notes: '' })
      .expect(201);
    expect(created.body.data.email).toBeUndefined();

    const cleared = await request(app)
      .patch(`/api/v1/borrowers/${created.body.data._id}`)
      .set('Cookie', cookie)
      .send({ phone: '' })
      .expect(200);
    expect(cleared.body.data.phone).toBeUndefined();
  });

  test('rejects loan dates that are not ISO formatted', async () => {
    const { cookie } = await createSession();
    const borrower = await createBorrower(cookie);

    await request(app)
      .post('/api/v1/loans')
      .set('Cookie', cookie)
      .send({ ...createLoanPayload(borrower._id), lentOn: 'yesterday' })
      .expect(400);
  });

  test('supports loan CRUD, status/search filters, and 25-record pagination', async () => {
    const { cookie, userId } = await createSession();
    const borrower = await createBorrower(cookie);
    const docs = Array.from({ length: 25 }, (_, index) => ({
      ...createLoanPayload(borrower._id, index),
      userId,
    }));
    await Loan.insertMany(docs);

    const firstPage = await request(app)
      .get('/api/v1/loans')
      .set('Cookie', cookie)
      .expect(200);
    expect(firstPage.body.data).toHaveLength(10);
    expect(firstPage.body.meta).toEqual({
      page: 1,
      limit: 10,
      total: 25,
      totalPages: 3,
    });

    const thirdPage = await request(app)
      .get('/api/v1/loans?page=3')
      .set('Cookie', cookie)
      .expect(200);
    expect(thirdPage.body.data).toHaveLength(5);
    expect(thirdPage.body.meta.totalPages).toBe(3);

    const search = await request(app)
      .get('/api/v1/loans?q=Book%201')
      .set('Cookie', cookie)
      .expect(200);
    expect(search.body.meta.total).toBe(1);

    const firstLoan = firstPage.body.data[0];
    const updated = await request(app)
      .patch(`/api/v1/loans/${firstLoan._id}`)
      .set('Cookie', cookie)
      .send({ itemName: 'Updated Book' })
      .expect(200);
    expect(updated.body.data.itemName).toBe('Updated Book');

    const returned = await request(app)
      .post(`/api/v1/loans/${firstLoan._id}/return`)
      .set('Cookie', cookie)
      .expect(200);
    expect(returned.body.data.status).toBe('RETURNED');
    expect(returned.body.data.returnedOn).toBeTruthy();

    await request(app)
      .post(`/api/v1/loans/${firstLoan._id}/return`)
      .set('Cookie', cookie)
      .expect(409);

    await request(app)
      .delete(`/api/v1/loans/${firstLoan._id}`)
      .set('Cookie', cookie)
      .expect(200);
  });

  test('enforces user ownership and rejects a loan for another user borrower', async () => {
    const owner = await createSession('owner@example.com');
    const other = await createSession('other@example.com');
    const borrower = await createBorrower(owner.cookie);
    const loan = await request(app)
      .post('/api/v1/loans')
      .set('Cookie', owner.cookie)
      .send(createLoanPayload(borrower._id))
      .expect(201);

    await request(app)
      .get(`/api/v1/borrowers/${borrower._id}`)
      .set('Cookie', other.cookie)
      .expect(404);
    await request(app)
      .patch(`/api/v1/borrowers/${borrower._id}`)
      .set('Cookie', other.cookie)
      .send({ name: 'Intruder' })
      .expect(404);
    await request(app)
      .delete(`/api/v1/borrowers/${borrower._id}`)
      .set('Cookie', other.cookie)
      .expect(404);

    await request(app)
      .get(`/api/v1/loans/${loan.body.data._id}`)
      .set('Cookie', other.cookie)
      .expect(404);
    await request(app)
      .patch(`/api/v1/loans/${loan.body.data._id}`)
      .set('Cookie', other.cookie)
      .send({ itemName: 'Intruder' })
      .expect(404);
    await request(app)
      .post(`/api/v1/loans/${loan.body.data._id}/return`)
      .set('Cookie', other.cookie)
      .expect(404);
    await request(app)
      .delete(`/api/v1/loans/${loan.body.data._id}`)
      .set('Cookie', other.cookie)
      .expect(404);

    await request(app)
      .post('/api/v1/loans')
      .set('Cookie', other.cookie)
      .send(createLoanPayload(borrower._id))
      .expect(404);
  });

  test('validates input and reports dashboard counts and due-soon loans', async () => {
    const { cookie, userId } = await createSession();
    const borrower = await createBorrower(cookie);
    await request(app)
      .post('/api/v1/loans')
      .set('Cookie', cookie)
      .send({
        ...createLoanPayload(borrower._id),
        dueOn: '2025-12-01T00:00:00.000Z',
      })
      .expect(400);

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const dueSoon = new Date(today);
    dueSoon.setUTCDate(dueSoon.getUTCDate() + 2);
    const overdue = new Date(today);
    overdue.setUTCDate(overdue.getUTCDate() - 2);
    await Loan.insertMany([
      {
        ...createLoanPayload(borrower._id),
        userId,
        itemName: 'Due Soon',
        dueOn: dueSoon,
      },
      {
        ...createLoanPayload(borrower._id),
        userId,
        itemName: 'Overdue',
        dueOn: overdue,
      },
      {
        ...createLoanPayload(borrower._id),
        userId,
        itemName: 'Returned',
        status: 'RETURNED',
        returnedOn: today,
      },
    ]);

    const dashboard = await request(app)
      .get('/api/v1/dashboard')
      .set('Cookie', cookie)
      .expect(200);
    expect(dashboard.body.data).toMatchObject({
      active: 2,
      overdue: 1,
      returned: 1,
    });
    expect(dashboard.body.data.dueSoon.map((loan) => loan.itemName)).toContain(
      'Due Soon',
    );

    const overdueFilter = await request(app)
      .get('/api/v1/loans?status=OVERDUE')
      .set('Cookie', cookie)
      .expect(200);
    expect(overdueFilter.body.data.map((loan) => loan.itemName)).toEqual([
      'Overdue',
    ]);
  });

  test('requires authentication on every protected endpoint', async () => {
    const protectedRequests = [
      () => request(app).get('/api/v1/users/me'),
      () => request(app).patch('/api/v1/users/me').send({ name: 'A Name' }),
      () =>
        request(app)
          .patch('/api/v1/users/me/password')
          .send({ currentPassword: 'a', newPassword: 'Securepass123' }),
      () => request(app).get('/api/v1/borrowers'),
      () => request(app).post('/api/v1/borrowers').send({ name: 'No Auth' }),
      () => request(app).get('/api/v1/borrowers/000000000000000000000000'),
      () => request(app).get('/api/v1/loans'),
      () => request(app).post('/api/v1/loans').send({}),
      () => request(app).get('/api/v1/loans/000000000000000000000000'),
      () => request(app).post('/api/v1/loans/000000000000000000000000/return'),
      () => request(app).get('/api/v1/dashboard'),
    ];
    const responses = await Promise.all(
      protectedRequests.map((send) => send()),
    );
    expect(responses.every((response) => response.status === 401)).toBe(true);
  });
});

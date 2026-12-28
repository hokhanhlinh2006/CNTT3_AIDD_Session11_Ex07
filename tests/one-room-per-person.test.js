import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('hai người khác nhau đặt hai phòng khác nhau cùng giờ vẫn thành công', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', date: '2099-10-01', startTime: '09:00', endTime: '10:00'})).status,
    201,
  );
  const res = await app.book({roomId: 2, owner: 'Hà', date: '2099-10-01', startTime: '09:00', endTime: '10:00'});
  assert.equal(res.status, 201);
});

test('cùng một người không được đặt hai phòng khác nhau chồng giờ (lệch giờ bắt đầu)', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', date: '2099-10-02', startTime: '09:00', endTime: '10:00', title: 'Họp Sen'})).status,
    201,
  );
  const res = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-10-02',
    startTime: '09:30',
    endTime: '10:30',
    title: 'Họp Trúc',
  });
  assert.equal(res.status, 409);
  assert.ok(res.body.error);
  assert.notEqual(res.body.error, 'Phòng đã có người đặt trong giờ này');
  assert.match(res.body.error, /phòng khác|đã có lịch/i);
  assert.equal((await app.listBookings()).filter((b) => b.title === 'Họp Trúc').length, 0);
});

test('cùng một người đặt hai phòng khác nhau ở hai khung giờ liền kề vẫn thành công', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', date: '2099-10-03', startTime: '09:00', endTime: '10:00'})).status,
    201,
  );
  const res = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-10-03',
    startTime: '10:00',
    endTime: '11:00',
  });
  assert.equal(res.status, 201);
});

test('cùng một người đặt phòng khác cùng giờ sau khi lịch cũ đã hủy vẫn thành công', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', date: '2099-10-04', startTime: '09:00', endTime: '10:00', title: 'Lịch sẽ hủy'})).status,
    201,
  );
  const old = (await app.listBookings()).find((b) => b.title === 'Lịch sẽ hủy');
  assert.equal((await app.api(`/api/bookings/${old.id}/cancel`, 'PATCH', {scope: 'single'})).status, 200);

  const res = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-10-04',
    startTime: '09:00',
    endTime: '10:00',
    title: 'Đặt lại phòng khác',
  });
  assert.equal(res.status, 201);
});

test('đặt lặp hằng tuần bị vướng lịch cá nhân ở phòng khác: báo trùng tuần vướng và cho phép đặt tuần còn trống', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', date: '2099-10-12', startTime: '14:00', endTime: '15:00', title: 'Vướng tuần 2'})).status,
    201,
  );

  const firstAttempt = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-10-05',
    startTime: '14:00',
    endTime: '15:00',
    title: 'Chuỗi phòng Trúc',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(firstAttempt.status, 409);
  assert.equal(firstAttempt.body.partialConflict, true);
  assert.deepEqual(firstAttempt.body.conflictDates, ['2099-10-12']);
  assert.equal((await app.listBookings()).filter((b) => b.title === 'Chuỗi phòng Trúc').length, 0);

  const skipAttempt = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-10-05',
    startTime: '14:00',
    endTime: '15:00',
    title: 'Chuỗi phòng Trúc',
    repeatWeekly: true,
    weeks: 3,
    skipConflicts: true,
  });
  assert.equal(skipAttempt.status, 201);
  assert.deepEqual(skipAttempt.body.dates, ['2099-10-05', '2099-10-19']);
});

test('đặt lặp hằng tuần trùng toàn bộ với lịch cá nhân ở phòng khác thì từ chối rõ lý do', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', date: '2099-11-02', startTime: '15:00', endTime: '16:00', repeatWeekly: true, weeks: 2})).status,
    201,
  );

  const res = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-11-02',
    startTime: '15:00',
    endTime: '16:00',
    title: 'Chuỗi trùng toàn bộ cá nhân',
    repeatWeekly: true,
    weeks: 2,
  });
  assert.equal(res.status, 409);
  assert.equal(res.body.partialConflict, undefined);
  assert.notEqual(res.body.error, 'Tất cả các tuần được chọn đều đã có lịch đặt');
  assert.match(res.body.error, /phòng khác|đã có lịch/i);
});

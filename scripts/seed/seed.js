import axios from 'axios';

const AUTH_URL = process.env.AUTH_SERVICE_URL || 'http://auth-service:3001';
const PATIENT_URL = process.env.PATIENT_SERVICE_URL || 'http://patient-service:3002';
const DOCTOR_URL = process.env.DOCTOR_SERVICE_URL || 'http://doctor-service:3003';
const APPOINTMENT_URL = process.env.APPOINTMENT_SERVICE_URL || 'http://appointment-service:3004';

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitFor(url, name, maxAttempts = 30) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      await axios.get(`${url}/health`, { timeout: 3000 });
      console.log(`${name} is up`);
      return;
    } catch (_) {}
    await sleep(2000);
  }
  throw new Error(`${name} did not become ready`);
}

async function main() {
  console.log('Waiting for services...');
  await waitFor(AUTH_URL, 'Auth');
  await waitFor(PATIENT_URL, 'Patient');
  await waitFor(DOCTOR_URL, 'Doctor');
  await waitFor(APPOINTMENT_URL, 'Appointment');
  await sleep(1000);

  let token = null;
  try {
    const reg = await axios.post(`${AUTH_URL}/auth/register`, {
      email: 'admin@medops.local',
      password: 'admin123',
      name: 'Admin',
      role: 'admin',
    });
    token = reg.data.token;
    console.log('Created admin user admin@medops.local / admin123');
  } catch (e) {
    if (e.response?.status === 409) {
      const login = await axios.post(`${AUTH_URL}/auth/login`, {
        email: 'admin@medops.local',
        password: 'admin123',
      });
      token = login.data.token;
      console.log('Logged in as admin');
    } else throw e;
  }

  const headers = { Authorization: `Bearer ${token}` };

  const doctorNames = [
    'Dr. Sarah Chen',
    'Dr. James Wilson',
    'Dr. Emily Rodriguez',
    'Dr. Michael Park',
    'Dr. Lisa Thompson',
  ];
  const specializations = ['Cardiology', 'General Medicine', 'Pediatrics', 'Orthopedics', 'Dermatology'];
  const doctorPayloads = doctorNames.map((name, i) => ({
    name: doctorNames[i],
    specialization: specializations[i],
    experience: 5 + i * 2,
    availability: 'Mon-Fri 9AM-5PM',
  }));

  const doctorIds = [];
  for (const d of doctorPayloads) {
    try {
      const res = await axios.post(`${DOCTOR_URL}/doctors`, d, { headers });
      doctorIds.push(res.data._id);
    } catch (e) {
      console.warn('Doctor create failed:', e.response?.data || e.message);
    }
  }
  if (doctorIds.length < 5) {
    const list = await axios.get(`${DOCTOR_URL}/doctors`);
    const existing = Array.isArray(list.data) ? list.data : [];
    while (doctorIds.length < 5 && existing.length > 0) {
      doctorIds.push(existing[doctorIds.length]._id);
    }
  }
  console.log(`Doctors: ${doctorIds.length}`);

  const firstNames = ['John', 'Jane', 'Robert', 'Maria', 'David', 'Anna', 'Paul', 'Laura', 'Daniel', 'Emma', 'Chris', 'Sophie', 'Mark', 'Olivia', 'Tom', 'Ella', 'Steve', 'Maya', 'Alex', 'Nina'];
  const lastNames = ['Smith', 'Doe', 'Brown', 'Johnson', 'Williams', 'Davis', 'Miller', 'Garcia', 'Martinez', 'Lee', 'Clark', 'Lewis', 'Walker', 'Hall', 'Allen', 'Young', 'King', 'Wright', 'Scott', 'Green'];
  const patientPayloads = [];
  for (let i = 0; i < 20; i++) {
    patientPayloads.push({
      name: `${firstNames[i]} ${lastNames[i]}`,
      age: 25 + (i % 40),
      gender: i % 2 === 0 ? 'male' : 'female',
      contact: `+1-555-${String(i).padStart(3, '0')}`,
      medicalHistory: i % 3 === 0 ? 'None' : 'Routine checkup',
    });
  }

  const patientIds = [];
  for (const p of patientPayloads) {
    try {
      const res = await axios.post(`${PATIENT_URL}/patients`, p, { headers });
      patientIds.push(res.data._id);
    } catch (e) {
      console.warn('Patient create failed:', e.response?.data || e.message);
    }
  }
  if (patientIds.length < 20) {
    const list = await axios.get(`${PATIENT_URL}/patients?limit=50`);
    const items = list.data?.items || list.data || [];
    for (const item of items) {
      if (!patientIds.includes(item._id)) patientIds.push(item._id);
      if (patientIds.length >= 20) break;
    }
  }
  console.log(`Patients: ${patientIds.length}`);

  const times = ['09:00', '10:00', '11:00', '14:00', '15:00'];
  let appointmentsCreated = 0;
  for (let i = 0; i < 10; i++) {
    const date = new Date();
    date.setDate(date.getDate() + (i % 7));
    const dateStr = date.toISOString().slice(0, 10);
    try {
      await axios.post(
        `${APPOINTMENT_URL}/appointments`,
        {
          patientId: patientIds[i % patientIds.length],
          doctorId: doctorIds[i % doctorIds.length],
          date: dateStr,
          time: times[i % times.length],
          status: 'scheduled',
        },
        { headers }
      );
      appointmentsCreated++;
    } catch (e) {
      if (e.response?.status !== 409) console.warn('Appointment create failed:', e.response?.data || e.message);
    }
  }
  console.log(`Appointments: ${appointmentsCreated}`);

  console.log('Seed completed.');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

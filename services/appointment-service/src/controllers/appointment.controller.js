const Appointment = require('../models/Appointment');

function toDateKey(d) {
  const x = new Date(d);
  return x.toISOString().slice(0, 10);
}

exports.create = async (req, res) => {
  try {
    const { patientId, doctorId, date, time, status } = req.body;
    if (!patientId || !doctorId || !date || !time) {
      return res.status(400).json({ error: 'patientId, doctorId, date, and time are required' });
    }
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) {
      return res.status(400).json({ error: 'Invalid date' });
    }
    const start = new Date(dateObj);
    start.setHours(0, 0, 0, 0);
    const end = new Date(dateObj);
    end.setHours(23, 59, 59, 999);
    const existing = await Appointment.findOne({
      doctorId,
      date: { $gte: start, $lte: end },
      time,
      status: { $ne: 'cancelled' },
    });
    if (existing) {
      return res.status(409).json({ error: 'Doctor is already booked for this date and time' });
    }
    const appointment = await Appointment.create({
      patientId,
      doctorId,
      date: dateObj,
      time,
      status: status || 'scheduled',
    });
    return res.status(201).json(appointment);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Duplicate booking' });
    return res.status(400).json({ error: err.message });
  }
};

exports.list = async (req, res) => {
  try {
    const filter = {};
    if (req.query.doctorId) filter.doctorId = req.query.doctorId;
    if (req.query.patientId) filter.patientId = req.query.patientId;
    if (req.query.date) {
      const d = new Date(req.query.date);
      const start = new Date(d);
      start.setHours(0, 0, 0, 0);
      const end = new Date(d);
      end.setHours(23, 59, 59, 999);
      filter.date = { $gte: start, $lte: end };
    }
    const appointments = await Appointment.find(filter)
      .populate('patientId', 'name contact')
      .populate('doctorId', 'name specialization')
      .sort({ date: 1, time: 1 })
      .lean();
    return res.json(appointments);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndDelete(req.params.id);
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });
    return res.status(204).send();
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

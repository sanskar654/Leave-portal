const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Joi = require('joi');

console.log('✅ authController loaded');

const registerSchema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  role: Joi.string().valid('employee', 'manager').default('employee')
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

exports.register = async (req, res) => {
  try {
    console.log('📝 Register request received:', req.body);
    const { error } = registerSchema.validate(req.body);
    if (error) {
      console.error('❌ Validation error:', error.details[0].message);
      return res.status(400).json({ msg: error.details[0].message });
    }

    let user = await User.findOne({ email: req.body.email });
    if (user) {
      console.error('❌ User already exists');
      return res.status(400).json({ msg: 'User already exists' });
    }

    console.log('🔐 Creating new user');
    user = new User(req.body);
    await user.save();

    const payload = { user: { id: user.id, role: user.role, name: user.name } };
    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: '30d' },
      (err, token) => {
        if (err) {
          console.error('❌ JWT error:', err);
          return res.status(500).json({ msg: 'Server error' });
        }
        console.log('✅ User registered successfully');
        res.json({
          token,
          user: { 
            id: user.id, 
            name: user.name, 
            email: user.email, 
            role: user.role,
            employeeCode: user.employeeCode,
            leaveBalances: user.leaveBalances,
            leaveEntitlement: user.leaveEntitlement
          }
        });
      }
    );
  } catch (err) {
    console.error('❌ Register server error:', err.message || err);
    // MongoDB duplicate key error (e.g. duplicate email or employeeCode)
    if (err.code === 11000) {
      const field = Object.keys(err.keyValue || {})[0] || 'field';
      const value = err.keyValue ? err.keyValue[field] : '';
      return res.status(400).json({ msg: `An account with this ${field} (${value}) already exists.` });
    }
    // Mongoose validation errors
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message).join(', ');
      return res.status(400).json({ msg: messages });
    }
    res.status(500).json({ msg: `Server error: ${err.message}` });
  }
};

exports.login = async (req, res) => {
  try {
    console.log('🔑 Login request received:', req.body);
    const { error } = loginSchema.validate(req.body);
    if (error) {
      console.error('❌ Validation error:', error.details[0].message);
      return res.status(400).json({ msg: error.details[0].message });
    }

    const user = await User.findOne({ email: req.body.email });
    if (!user) {
      console.error('❌ User not found');
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(req.body.password, user.password);
    if (!isMatch) {
      console.error('❌ Invalid password');
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    const payload = { user: { id: user.id, role: user.role, name: user.name } };
    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: '30d' },
      (err, token) => {
        if (err) {
          console.error('❌ JWT error:', err);
          return res.status(500).json({ msg: 'Server error' });
        }
        console.log('✅ User logged in successfully');
        res.json({
          token,
          user: { 
            id: user.id, 
            name: user.name, 
            email: user.email, 
            role: user.role,
            employeeCode: user.employeeCode,
            leaveBalances: user.leaveBalances,
            leaveEntitlement: user.leaveEntitlement
          }
        });
      }
    );
  } catch (err) {
    console.error('❌ Login server error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
};

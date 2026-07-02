const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['employee', 'manager'], default: 'employee' },
  employeeCode: { 
    type: String, 
    unique: true, 
    required: true 
  },
  // Remaining leave balance (deducted when leave is approved)
  leaveBalances: {
    earnedLeave:    { type: Number, default: 15 }, // 15 days/year (Factories Act standard)
    casualLeave:    { type: Number, default: 8  }, // 8 days/year (company policy)
    sickLeave:      { type: Number, default: 8  }, // 8 days/year (company policy)
    maternityLeave: { type: Number, default: 182}, // 26 weeks (Maternity Benefit Act 2017)
    paternityLeave: { type: Number, default: 7  }, // 7 days (company policy)
    unpaidLeave:    { type: Number, default: 0  }  // Tracked separately, no fixed limit
  },
  // Original annual entitlement (never modified — used to compute "taken" days)
  leaveEntitlement: {
    earnedLeave:    { type: Number, default: 15 },
    casualLeave:    { type: Number, default: 8  },
    sickLeave:      { type: Number, default: 8  },
    maternityLeave: { type: Number, default: 182},
    paternityLeave: { type: Number, default: 7  },
    unpaidLeave:    { type: Number, default: 0  }
  }
});

// Generate employee code before validation
userSchema.pre('validate', async function() {
  if (!this.employeeCode) {
    try {
      // Sort by _id descending (insertion order) — reliable unlike string sort on employeeCode
      const latestUser = await this.constructor.findOne(
        { employeeCode: { $exists: true, $ne: null } },
        { employeeCode: 1 }
      ).sort({ _id: -1 });

      let nextNumber = 1001;
      if (latestUser && latestUser.employeeCode) {
        const parts = latestUser.employeeCode.split('-');
        const currentNumber = parseInt(parts[parts.length - 1]);
        if (!isNaN(currentNumber)) {
          nextNumber = currentNumber + 1;
        }
      }
      this.employeeCode = `EMP-${nextNumber}`;
    } catch (err) {
      console.error('❌ Error generating employeeCode:', err);
      // Fallback: use timestamp-based code to avoid blocking registration
      this.employeeCode = `EMP-${Date.now()}`;
    }
  }
});

// Hash password before saving
userSchema.pre('save', async function() {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

module.exports = mongoose.model('User', userSchema);

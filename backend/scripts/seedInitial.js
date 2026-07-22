/**
 * Seed Initial Data
 * Creates the default admin user and a default profile on first run.
 * Idempotent — safe to run every server startup.
 */

const { User, Profile } = require('../models');

const seedInitialData = async () => {
  try {
    // ── Seed admin user ──────────────────────────────────
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@yourportfolio.com').toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123!';
    const existingAdmin = await User.findOne({ where: { email: adminEmail } });

    if (!existingAdmin) {
      await User.create({
        name: 'Admin',
        email: adminEmail,
        password: adminPassword,
        role: 'super_admin'
      });
      console.log(`✅ Default admin created: ${adminEmail}`);
      console.log(`   ⚠️  Please change the default password after first login!`);
    } else if (adminPassword) {
      await existingAdmin.update({
        password: adminPassword,
        role: existingAdmin.role || 'super_admin',
        is_active: true
      });
      console.log(`✅ Admin password synced for: ${adminEmail}`);
    }

    // ── Seed default profile ────────────────────────────
    const existingProfile = await Profile.findOne();
    if (!existingProfile) {
      await Profile.create({
        name: 'Your Name',
        title: 'Senior Cloud Engineer & AWS Architect',
        bio: 'Passionate cloud engineer specializing in AWS architecture, DevOps automation, and building scalable, cost-optimized cloud solutions. I transform infrastructure with code, containers, and cloud-native services.',
        location: 'San Francisco, CA',
        email: adminEmail,
        years_experience: 5,
        projects_count: 20,
        certifications_count: 6,
        github_url: 'https://github.com',
        linkedin_url: 'https://linkedin.com'
      });
      console.log('✅ Default profile created. Edit it from the Admin Dashboard.');
    }
  } catch (error) {
    console.error('⚠️  Seed initial data warning:', error.message);
    // Non-fatal — app can still run
  }
};

module.exports = seedInitialData;

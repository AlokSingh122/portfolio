/**
 * Demo Data Seed Script
 * Populates sample skills, projects, and videos for demonstration.
 * Usage: npm run seed
 * Safe to run multiple times — checks for existing data first.
 */

require('dotenv').config();
const { connectDB } = require('../src/config/database');
const { syncDatabase, Skill, Project, Video, Certificate } = require('../src/models');
const seedInitialData = require('./seedInitial');

const sampleSkills = [
  { name: 'Amazon EC2', icon: 'fab fa-aws', category: 'Cloud & AWS', level: 95, level_label: 'Expert', description: 'Provisioning, scaling, and managing virtual servers in the cloud.', is_featured: true, sort_order: 1 },
  { name: 'Amazon S3', icon: 'fab fa-aws', category: 'Cloud & AWS', level: 95, level_label: 'Expert', description: 'Object storage architecture, lifecycle policies, and static hosting.', is_featured: true, sort_order: 2 },
  { name: 'AWS Lambda', icon: 'fab fa-aws', category: 'Cloud & AWS', level: 88, level_label: 'Advanced', description: 'Serverless compute for event-driven applications.', sort_order: 3 },
  { name: 'Amazon RDS', icon: 'fab fa-aws', category: 'Cloud & AWS', level: 90, level_label: 'Advanced', description: 'Managed relational databases with high availability.', sort_order: 4 },
  { name: 'Docker', icon: 'fab fa-docker', category: 'DevOps & CI/CD', level: 92, level_label: 'Expert', description: 'Containerization for consistent dev-to-prod environments.', is_featured: true, sort_order: 5 },
  { name: 'Kubernetes', icon: 'fas fa-dharmachakra', category: 'DevOps & CI/CD', level: 80, level_label: 'Advanced', description: 'Container orchestration at scale.', sort_order: 6 },
  { name: 'Terraform', icon: 'fas fa-cubes', category: 'DevOps & CI/CD', level: 87, level_label: 'Advanced', description: 'Infrastructure as Code for reproducible cloud environments.', is_featured: true, sort_order: 7 },
  { name: 'Jenkins', icon: 'fab fa-jenkins', category: 'DevOps & CI/CD', level: 78, level_label: 'Advanced', description: 'CI/CD pipeline automation and build orchestration.', sort_order: 8 },
  { name: 'Node.js', icon: 'fab fa-node-js', category: 'Programming', level: 90, level_label: 'Expert', description: 'Backend JavaScript runtime for scalable APIs.', sort_order: 9 },
  { name: 'Python', icon: 'fab fa-python', category: 'Programming', level: 85, level_label: 'Advanced', description: 'Scripting, automation, and data processing.', sort_order: 10 },
  { name: 'MySQL', icon: 'devicon-mysql-plain', category: 'Databases', level: 88, level_label: 'Advanced', description: 'Relational database design and query optimization.', sort_order: 11 },
  { name: 'MongoDB', icon: 'devicon-mongodb-plain', category: 'Databases', level: 75, level_label: 'Advanced', description: 'NoSQL document database for flexible data models.', sort_order: 12 },
  { name: 'Nginx', icon: 'devicon-nginx-plain', category: 'Infrastructure', level: 85, level_label: 'Advanced', description: 'Reverse proxy, load balancing, and web serving.', sort_order: 13 },
  { name: 'CloudWatch', icon: 'fab fa-aws', category: 'Monitoring', level: 82, level_label: 'Advanced', description: 'Metrics, logs, and alerting for AWS resources.', sort_order: 14 },
  { name: 'IAM Security', icon: 'fas fa-shield-alt', category: 'Security', level: 90, level_label: 'Expert', description: 'Identity and access management best practices.', is_featured: true, sort_order: 15 }
];

const sampleProjects = [
  {
    title: 'Serverless Image Processing Pipeline',
    short_description: 'Event-driven image resizing and optimization using Lambda and S3.',
    description: 'A fully serverless pipeline that automatically resizes, compresses, and optimizes images uploaded to S3, triggered by S3 events and processed via Lambda functions, with results stored back to a CDN-backed bucket.',
    technologies: ['Node.js', 'AWS SDK', 'Sharp'],
    aws_services: ['S3', 'Lambda', 'CloudFront', 'API Gateway'],
    github_url: 'https://github.com',
    live_demo_url: '',
    status: 'Completed',
    category: 'Serverless',
    is_featured: true,
    sort_order: 1
  },
  {
    title: 'Multi-Tier Web App on EC2 with Auto Scaling',
    short_description: 'Highly available 3-tier architecture with load balancing and auto-scaling.',
    description: 'Designed and deployed a production-grade 3-tier web application using an Application Load Balancer, Auto Scaling Groups across multiple AZs, and a Multi-AZ RDS backend for high availability and fault tolerance.',
    technologies: ['Express.js', 'React', 'PM2', 'Nginx'],
    aws_services: ['EC2', 'RDS', 'ALB', 'Auto Scaling', 'VPC'],
    github_url: 'https://github.com',
    live_demo_url: '',
    status: 'Completed',
    category: 'Infrastructure',
    is_featured: true,
    sort_order: 2
  },
  {
    title: 'Infrastructure as Code with Terraform',
    short_description: 'Modular Terraform setup provisioning a complete VPC and EKS cluster.',
    description: 'A reusable, modular Terraform codebase that provisions an entire AWS environment from scratch — VPC, subnets, security groups, an EKS cluster, and supporting IAM roles — enabling repeatable environment creation.',
    technologies: ['Terraform', 'HCL', 'Helm'],
    aws_services: ['VPC', 'EKS', 'IAM', 'Route 53'],
    github_url: 'https://github.com',
    live_demo_url: '',
    status: 'In Progress',
    category: 'DevOps',
    sort_order: 3
  },
  {
    title: 'CI/CD Pipeline with GitHub Actions & CodeDeploy',
    short_description: 'Fully automated build, test, and deploy pipeline to EC2.',
    description: 'Built an automated CI/CD pipeline using GitHub Actions that runs tests, builds Docker images, pushes to ECR, and deploys to EC2 via CodeDeploy with zero-downtime rolling deployments.',
    technologies: ['GitHub Actions', 'Docker', 'Bash'],
    aws_services: ['CodeDeploy', 'ECR', 'EC2', 'CloudWatch'],
    github_url: 'https://github.com',
    live_demo_url: '',
    status: 'Completed',
    category: 'DevOps',
    sort_order: 4
  }
];

const sampleVideos = [
  {
    title: 'AWS S3 Static Website in 60 Seconds',
    description: 'Quick walkthrough of hosting a static website on Amazon S3 with CloudFront.',
    video_url: '',
    category: 'AWS',
    duration_label: '0:58',
    is_featured: true,
    sort_order: 1
  },
  {
    title: 'Deploying with Terraform — Demo',
    description: 'A short demo showing terraform plan and apply provisioning a VPC.',
    video_url: '',
    category: 'DevOps',
    duration_label: '1:24',
    sort_order: 2
  }
];

(async () => {
  try {
    console.log('🔄 Connecting to database...');
    await connectDB();
    await syncDatabase();
    await seedInitialData();

    const skillCount = await Skill.count();
    if (skillCount === 0) {
      await Skill.bulkCreate(sampleSkills);
      console.log(`✅ Seeded ${sampleSkills.length} sample skills.`);
    } else {
      console.log(`ℹ️  Skills already exist (${skillCount}). Skipping skill seed.`);
    }

    const projectCount = await Project.count();
    if (projectCount === 0) {
      for (const p of sampleProjects) await Project.create(p);
      console.log(`✅ Seeded ${sampleProjects.length} sample projects.`);
    } else {
      console.log(`ℹ️  Projects already exist (${projectCount}). Skipping project seed.`);
    }

    const videoCount = await Video.count();
    if (videoCount === 0) {
      console.log('ℹ️  Skipping video seed — videos require actual S3 file uploads via admin dashboard.');
    }

    console.log('✅ Demo data seed complete.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
})();

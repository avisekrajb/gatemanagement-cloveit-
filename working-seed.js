const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

console.log('🚀 Starting database seeding...\n');

async function seedDatabase() {
    try {
        // Connect to MongoDB
        await mongoose.connect('mongodb://localhost:27017/visitor_management', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('✅ Connected to MongoDB');
        
        // Get database instance
        const db = mongoose.connection.db;
        
        // Drop all collections
        const collections = await db.listCollections().toArray();
        for (const collection of collections) {
            await db.dropCollection(collection.name);
            console.log(`✅ Dropped collection: ${collection.name}`);
        }
        console.log('✅ All collections dropped');
        
        // Define schemas
        const userSchema = new mongoose.Schema({
            name: String,
            email: { type: String, unique: true },
            password: String,
            role: String,
            department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
            gate: { type: mongoose.Schema.Types.ObjectId, ref: 'Gate' },
            phone: String,
            isActive: { type: Boolean, default: true },
            accessLevel: String
        }, { timestamps: true });
        
        const departmentSchema = new mongoose.Schema({
            name: { type: String, unique: true },
            code: { type: String, unique: true },
            description: String,
            isActive: { type: Boolean, default: true }
        }, { timestamps: true });
        
        const gateSchema = new mongoose.Schema({
            gateNumber: { type: String, unique: true },
            name: String,
            location: String,
            gateType: String,
            isActive: { type: Boolean, default: true }
        }, { timestamps: true });
        
        // Register models
        const User = mongoose.model('User', userSchema);
        const Department = mongoose.model('Department', departmentSchema);
        const Gate = mongoose.model('Gate', gateSchema);
        
        // Create departments
        console.log('\n📋 Creating departments...');
        const departments = [
            { name: 'Tax Department', code: 'TAX', description: 'Handles tax related matters', isActive: true },
            { name: 'Ward Office', code: 'WARD', description: 'Local ward administration', isActive: true },
            { name: 'Revenue Department', code: 'REV', description: 'Revenue collection department', isActive: true },
            { name: 'Engineering Department', code: 'ENG', description: 'Infrastructure and engineering', isActive: true }
        ];
        
        const createdDepartments = [];
        for (const dept of departments) {
            const department = await Department.create(dept);
            createdDepartments.push(department);
            console.log(`  ✅ Created: ${department.name}`);
        }
        
        // Create gates
        console.log('\n🚪 Creating gates...');
        const gates = [
            { gateNumber: 'G001', name: 'Main Gate', location: 'Main Entrance', gateType: 'main', isActive: true },
            { gateNumber: 'G002', name: 'Parking Gate', location: 'Parking Area', gateType: 'parking', isActive: true },
            { gateNumber: 'G003', name: 'Service Gate', location: 'Service Area', gateType: 'service', isActive: true }
        ];
        
        const createdGates = [];
        for (const gate of gates) {
            const createdGate = await Gate.create(gate);
            createdGates.push(createdGate);
            console.log(`  ✅ Created: ${createdGate.name} (${createdGate.gateNumber})`);
        }
        
        // Find gate references
        const mainGate = createdGates.find(g => g.gateNumber === 'G001');
        const parkingGate = createdGates.find(g => g.gateNumber === 'G002');
        const serviceGate = createdGates.find(g => g.gateNumber === 'G003');
        
        // Find department references
        const taxDept = createdDepartments.find(d => d.code === 'TAX');
        const wardDept = createdDepartments.find(d => d.code === 'WARD');
        const revenueDept = createdDepartments.find(d => d.code === 'REV');
        const engineeringDept = createdDepartments.find(d => d.code === 'ENG');
        
        // Create users from your table
        console.log('\n👤 Creating users from table...');
        const hashedPassword = await bcrypt.hash('password123', 10);
        const superAdminPassword = await bcrypt.hash('superadmin123', 10);
        
        const users = [
            // Super Admin from your table
            {
                name: 'Super Admin',
                email: 'admin@system.com',
                password: hashedPassword,
                role: 'super_admin',
                department: null,
                gate: null,
                phone: '9800000000',
                isActive: true,
                accessLevel: 'Full System Access'
            },
            // Additional Super Admin (from original script)
            {
                name: 'Super Admin 2',
                email: 'superadmin@system.com',
                password: superAdminPassword,
                role: 'super_admin',
                department: null,
                gate: null,
                phone: '9800000009',
                isActive: true,
                accessLevel: 'Full System Access'
            },
            // Admin from your table
            {
                name: 'Admin',
                email: 'admin2@system.com',
                password: hashedPassword,
                role: 'admin',
                department: null,
                gate: null,
                phone: '9800000001',
                isActive: true,
                accessLevel: 'High Access (No Super Admin)'
            },
            // Security Supervisor from your table
            {
                name: 'Security Supervisor',
                email: 'security@gate.com',
                password: hashedPassword,
                role: 'security_supervisor',
                department: null,
                gate: mainGate._id,
                phone: '9800000002',
                isActive: true,
                accessLevel: 'Security + Gate Operations'
            },
            // Gate Operator 1 from your table
            {
                name: 'Gate Operator',
                email: 'operator1@gate.com',
                password: hashedPassword,
                role: 'gate_operator',
                department: null,
                gate: mainGate._id,
                phone: '9800000003',
                isActive: true,
                accessLevel: 'Gate Operations Only'
            },
            // Gate Operator 2 from your table
            {
                name: 'Gate Operator 2',
                email: 'operator2@gate.com',
                password: hashedPassword,
                role: 'gate_operator',
                department: null,
                gate: parkingGate._id,
                phone: '9800000004',
                isActive: true,
                accessLevel: 'Gate Operations Only'
            },
            // Department Officer (Tax) from your table
            {
                name: 'Department Officer (Tax)',
                email: 'officer@tax.com',
                password: hashedPassword,
                role: 'department_officer',
                department: taxDept._id,
                gate: null,
                phone: '9800000005',
                isActive: true,
                accessLevel: 'Department Operations'
            },
            // Department Officer (Ward) from your table
            {
                name: 'Department Officer (Ward)',
                email: 'officer@ward.com',
                password: hashedPassword,
                role: 'department_officer',
                department: wardDept._id,
                gate: null,
                phone: '9800000006',
                isActive: true,
                accessLevel: 'Department Operations'
            },
            // Department Officer (Revenue) from your table
            {
                name: 'Department Officer (Revenue)',
                email: 'officer@revenue.com',
                password: hashedPassword,
                role: 'department_officer',
                department: revenueDept._id,
                gate: null,
                phone: '9800000007',
                isActive: true,
                accessLevel: 'Department Operations'
            },
            // Department Officer (Engineering) from your table
            {
                name: 'Department Officer (Engineering)',
                email: 'officer@engineering.com',
                password: hashedPassword,
                role: 'department_officer',
                department: engineeringDept._id,
                gate: null,
                phone: '9800000008',
                isActive: true,
                accessLevel: 'Department Operations'
            },
            // Additional Admin User (from original script)
            {
                name: 'Admin User',
                email: 'admin@admin.com',
                password: hashedPassword,
                role: 'admin',
                department: null,
                gate: null,
                phone: '9800000010',
                isActive: true,
                accessLevel: 'High Access (No Super Admin)'
            }
        ];

        for (const user of users) {
            await User.create(user);
            console.log(`  ✅ Created: ${user.name} (${user.email}) - Role: ${user.role}`);
        }
        
        // Create test visitor
        console.log('\n🎫 Creating test visitor...');
        const Visitor = mongoose.model('Visitor', new mongoose.Schema({
            visitorId: String,
            name: String,
            phone: String,
            department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
            gate: { type: mongoose.Schema.Types.ObjectId, ref: 'Gate' },
            entryTime: Date,
            status: String
        }, { timestamps: true }));
        
        await Visitor.create({
            visitorId: 'VIS' + Date.now(),
            name: 'John Doe',
            phone: '9812345678',
            department: taxDept._id,
            gate: mainGate._id,
            entryTime: new Date(),
            status: 'in_progress'
        });
        console.log('  ✅ Created test visitor: John Doe');
        
        // Summary
        console.log('\n' + '='.repeat(60));
        console.log('🎉 DATABASE SEEDING COMPLETE!');
        console.log('='.repeat(60));
        console.log('\n📊 SUMMARY:');
        console.log(`  Departments: ${createdDepartments.length}`);
        console.log(`  Gates: ${createdGates.length}`);
        console.log(`  Users: ${users.length}`);
        
        console.log('\n🔑 LOGIN CREDENTIALS (All use "password123" except Super Admin 2):');
        console.log('  Super Admin 1:        admin@system.com');
        console.log('  Super Admin 2:        superadmin@system.com / superadmin123');
        console.log('  Admin 1:              admin2@system.com');
        console.log('  Admin 2:              admin@admin.com');
        console.log('  Security Supervisor:  security@gate.com');
        console.log('  Gate Operator 1:      operator1@gate.com');
        console.log('  Gate Operator 2:      operator2@gate.com');
        console.log('  Tax Officer:          officer@tax.com');
        console.log('  Ward Officer:         officer@ward.com');
        console.log('  Revenue Officer:      officer@revenue.com');
        console.log('  Engineering Officer:  officer@engineering.com');
        
        console.log('\n🎯 ROLES MAPPING:');
        console.log('  super_admin          - Full system access');
        console.log('  admin                - High access (no super admin features)');
        console.log('  security_supervisor  - Security + Gate operations');
        console.log('  gate_operator        - Gate operations only');
        console.log('  department_officer   - Department operations only');
        
        console.log('\n✅ Seed completed successfully!');
        
        await mongoose.connection.close();
        process.exit(0);
        
    } catch (error) {
        console.error('\n❌ SEEDING FAILED:', error.message);
        console.error('Error details:', error);
        process.exit(1);
    }
}

// Run the seed
seedDatabase();